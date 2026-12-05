import type { CSSProperties, ReactNode } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import AmbientCanvas from './components/shell/AmbientCanvas'
import BottomBar from './components/shell/BottomBar'
import { CopyButton, Toggles } from './components/shell/Controls'
import RootView from './components/shell/RootView'
import SearchOverlay from './components/shell/SearchOverlay'
import SearchResults from './components/shell/SearchResults'
import TopBar from './components/shell/TopBar'
import AboutView from './components/views/AboutView'
import BlogView from './components/views/BlogView'
import ContactView from './components/views/ContactView'
import CourseView from './components/views/CourseView'
import EssayView from './components/views/EssayView'
import ProjectView from './components/views/ProjectView'
import ProjectsView from './components/views/ProjectsView'
import StudyLogView from './components/views/StudyLogView'
import TrajectoryView from './components/views/TrajectoryView'
import { IS_JAPANESE_AVAILABLE } from './config'
import { blogPostsData, upcomingPostData } from './data/blogPosts'
import { shellText } from './data/shellText'
import { socialLinks } from './data/socialLinks'
import { coursesData, crossroadsRoutesData, projectsData, timelineEventsData, uiText } from './data/translations'
import { useLanguage } from './hooks/useLanguage'
import { useTheme } from './hooks/useTheme'
import { useToast } from './hooks/useToast'
import { copyText, hasTextSelection, isTypingTarget, useCopy } from './lib/clipboard'
import {
  aboutMarkdown,
  contactMarkdown,
  courseMarkdown,
  essayMarkdown,
  projectMarkdown,
  sortEssays,
  trajectoryMarkdown,
} from './lib/content'
import { NavContext } from './lib/navContext'
import type { NavigateOptions, Route } from './lib/router'
import { canonicalUrl, isAncestor, parentOf, pathString, toPath, useRouter } from './lib/router'
import { buildIndex, pillars as buildPillars, groupResults, search } from './lib/search'
import { useStudyLogFeed } from './lib/studyLog'
import { TINTS, tintOf } from './lib/tint'

const hasFinePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches
const desktopQuery = window.matchMedia('(min-width: 768px)')

/*
 * Desktop scrolls only the shell's centre viewport; mobile scrolls the document natively. These
 * read and write whichever one is live.
 */
function readScroll(viewport: HTMLElement): number {
  return desktopQuery.matches ? viewport.scrollTop : window.scrollY
}
function writeScroll(viewport: HTMLElement, top: number) {
  if (desktopQuery.matches) viewport.scrollTop = top
  else window.scrollTo(0, top)
}

interface ResolvedView {
  node: ReactNode
  /** Document title for the browser tab */
  title: string
  /** Markdown for `[copy]`; views without it copy their URL */
  markdown?: string
}

export default function App() {
  const { isDark, toggleTheme } = useTheme()
  const { lang, toggleLang: switchLang } = useLanguage()
  const { toast, showToast } = useToast()
  const { route, anchor, navKey, navKind, navigate: routerNavigate } = useRouter()
  const feed = useStudyLogFeed()
  const primaryCopy = useCopy()

  const viewportRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const overlayInputRef = useRef<HTMLInputElement>(null)
  const savedScroll = useRef(0)
  const [query, setQuery] = useState('')
  // Mobile: the full-screen search sheet behind the top bar's [ / ]
  const [searchOpen, setSearchOpen] = useState(false)
  const [resultActive, setResultActive] = useState(0)
  const [pillarActive, setPillarActive] = useState(0)

  const ui = uiText[lang]
  const shell = shellText[lang]
  const courses = coursesData[lang]
  const projects = projectsData[lang]
  const events = timelineEventsData[lang]
  const posts = useMemo(() => sortEssays(blogPostsData[lang]), [lang])

  const toggleLang = useCallback(() => {
    if (!IS_JAPANESE_AVAILABLE) {
      showToast('日本語版は現在更新中です', 'Japanese translation is currently under review.')
      return
    }
    switchLang()
  }, [showToast, switchLang])

  /* ─── Search ──────────────────────────────────────────────────────────────────────────────── */

  const entries = feed.status === 'ready' ? feed.entries : null
  const pillars = useMemo(() => buildPillars(ui, shell, lang), [ui, shell, lang])
  const index = useMemo(() => buildIndex(ui, shell, lang, entries ?? []), [ui, shell, lang, entries])
  const isSearching = query.trim().length > 0
  const groups = useMemo(() => (isSearching ? groupResults(search(index, query)) : []), [index, isSearching, query])
  const results = useMemo(() => groups.flatMap((g) => g.items), [groups])
  const activeResult = Math.min(resultActive, Math.max(0, results.length - 1))

  // Desktop results replace the document in the centre viewport; mobile shows them in the sheet
  const resultsInViewport = isSearching && !searchOpen

  // Entering search remembers where the document was scrolled; leaving it puts the reader back
  const updateQuery = useCallback(
    (value: string) => {
      const viewport = viewportRef.current
      const was = query.trim().length > 0
      const now = value.trim().length > 0
      setQuery(value)
      setResultActive(0)
      // The sheet covers the page, which keeps its place on its own
      if (searchOpen) return
      if (!was && now && viewport) savedScroll.current = viewport.scrollTop
      if (viewport && was !== now) {
        const top = now ? 0 : savedScroll.current
        requestAnimationFrame(() => (viewport.scrollTop = top))
      }
    },
    [query, searchOpen],
  )

  const openSearch = useCallback(() => {
    // Rendered and focused within the tap itself, so iOS raises the keyboard
    flushSync(() => setSearchOpen(true))
    overlayInputRef.current?.focus()
  }, [])
  const closeSearch = useCallback(() => {
    setSearchOpen(false)
    setQuery('')
    setResultActive(0)
  }, [])

  /*
   * Per-route scroll memory. Just before the view changes (an in-app link, ←, Esc, a breadcrumb,
   * or browser Back/Forward) the scroll position is stored under the route being left: the centre
   * viewport's scrollTop on desktop, window.scrollY on mobile. While desktop search results fill the
   * viewport, the document's own position is the one parked in savedScroll.
   */
  const scrollMemory = useRef(new Map<string, number>())
  const shownRoute = useRef<Route>(route)
  const parkedRef = useRef(resultsInViewport)
  useEffect(() => {
    parkedRef.current = resultsInViewport
  })
  const rememberScroll = useCallback(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const top = parkedRef.current ? savedScroll.current : readScroll(viewport)
    scrollMemory.current.set(toPath(shownRoute.current), top)
  }, [])

  // Every navigation closes the search
  const navigate = useCallback(
    (next: Route, options?: NavigateOptions) => {
      rememberScroll()
      setQuery('')
      setSearchOpen(false)
      routerNavigate(next, options)
    },
    [rememberScroll, routerNavigate],
  )

  // Browser Back/Forward: this runs before React re-renders, so the old view is still on screen
  useEffect(() => {
    const onPop = () => {
      rememberScroll()
      setQuery('')
      setSearchOpen(false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [rememberScroll])

  useEffect(() => {
    document.getElementById(`opt-${activeResult}`)?.scrollIntoView({ block: 'nearest' })
  }, [activeResult])

  /* ─── Current view ────────────────────────────────────────────────────────────────────────── */

  const isRoot = route.view === 'root'
  const url = canonicalUrl(route)

  function resolveView(r: Route): ResolvedView {
    switch (r.view) {
      case 'root':
        return {
          node: (
            <RootView
              ui={ui}
              shell={shell}
              pillars={pillars}
              active={pillarActive}
              onActivate={setPillarActive}
              posts={posts}
              projects={projects}
              courses={courses}
              events={events}
              links={socialLinks}
              feed={feed}
            />
          ),
          title: 'Rikuto Mikado',
        }
      case 'about':
        return {
          node: <AboutView ui={ui} shell={shell} courses={courses} />,
          title: ui.aboutHeading,
          markdown: aboutMarkdown(ui, courses, url),
        }
      case 'course': {
        const course = courses.find((c) => c.imageKey === r.key) ?? courses[0]
        return {
          node: <CourseView course={course} courses={courses} ui={ui} shell={shell} />,
          title: course.title,
          markdown: courseMarkdown(course, ui, url),
        }
      }
      case 'trajectory':
        return {
          node: <TrajectoryView ui={ui} events={events} routes={crossroadsRoutesData[lang]} />,
          title: ui.trajectoryHeading,
          markdown: trajectoryMarkdown(ui, events, crossroadsRoutesData[lang], url),
        }
      case 'projects':
        return { node: <ProjectsView ui={ui} projects={projects} />, title: ui.navProjects }
      case 'project': {
        const project = projects.find((p) => p.id === r.id) ?? projects[0]
        return {
          node: <ProjectView project={project} projects={projects} ui={ui} shell={shell} />,
          title: project.title,
          markdown: projectMarkdown(project, url),
        }
      }
      case 'blog':
        return { node: <BlogView ui={ui} posts={posts} upcoming={upcomingPostData[lang]} />, title: ui.navBlog }
      case 'essay': {
        const post = posts.find((p) => p.id === r.id) ?? posts[0]
        return {
          node: <EssayView post={post} posts={posts} lang={lang} shell={shell} />,
          title: post.title,
          markdown: essayMarkdown(post, url),
        }
      }
      case 'study-log':
        return { node: <StudyLogView ui={ui} shell={shell} lang={lang} feed={feed} anchor={anchor} />, title: ui.navStudyLog }
      case 'contact':
        return {
          node: <ContactView ui={ui} shell={shell} links={socialLinks} />,
          title: ui.navContact,
          markdown: contactMarkdown(ui, socialLinks, url),
        }
    }
  }

  const view = resolveView(route)
  const copyPrimary = primaryCopy.copy
  const primaryText = view.markdown ?? url
  const doPrimaryCopy = useCallback(() => copyPrimary(primaryText), [copyPrimary, primaryText])

  useEffect(() => {
    document.title = isRoot ? view.title : `${view.title} — Rikuto Mikado`
  }, [isRoot, view.title])

  /*
   * After every navigation, before paint, position the centre viewport (never the window):
   *   - an anchor (from search) scrolls to its element;
   *   - moving up (to an ancestor via ←, Esc, a breadcrumb or [×]) or browser Back/Forward restores
   *     the position that route was left at;
   *   - anything else (going deeper, switching pillar) starts at the top.
   * The restore is applied again on the next frame in case late layout (fonts, feed) shifted it.
   */
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const previous = shownRoute.current
    shownRoute.current = route
    const target = anchor && anchor !== 'search' ? document.getElementById(anchor) : null
    let frame = 0
    if (target) target.scrollIntoView({ block: 'start' })
    else {
      const isUpward = navKind === 'pop' || isAncestor(route, previous)
      const top = isUpward ? (scrollMemory.current.get(toPath(route)) ?? 0) : 0
      writeScroll(viewport, top)
      if (top > 0) frame = requestAnimationFrame(() => writeScroll(viewport, top))
    }
    if (isRoot && (hasFinePointer || anchor === 'search')) inputRef.current?.focus({ preventScroll: true })
    else if (navKey > 0) viewport.focus({ preventScroll: true })
    return () => cancelAnimationFrame(frame)
    // Runs once per navigation: navKey changes with every one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navKey])

  /* ─── Keyboard ────────────────────────────────────────────────────────────────────────────── */

  const updateQueryRef = useRef(updateQuery)
  useEffect(() => {
    updateQueryRef.current = updateQuery
  })

  const keyState = useRef({ isSearching, searchOpen, results, activeResult, pillars, pillarActive, route, url })
  useEffect(() => {
    keyState.current = { isSearching, searchOpen, results, activeResult, pillars, pillarActive, route, url }
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const s = keyState.current
      // Mobile (with a hardware keyboard): the sheet's input is the search input
      const input = s.searchOpen ? overlayInputRef.current : inputRef.current
      if (!input) return
      const isMobileLayout = !desktopQuery.matches
      const isRootView = s.route.view === 'root'
      const inInput = event.target === input
      const onControl = !!(event.target as HTMLElement | null)?.closest?.('a, button')
      const mod = event.metaKey || event.ctrlKey
      const key = event.key

      if (mod && key.toLowerCase() === 'k') {
        event.preventDefault()
        if (isMobileLayout && !s.searchOpen) return openSearch()
        input.focus()
        input.select()
        return
      }
      if (mod && key.toLowerCase() === 'c') {
        if (inInput ? input.selectionStart !== input.selectionEnd : isTypingTarget(event.target) || hasTextSelection()) return
        event.preventDefault()
        const item = s.isSearching ? s.results[s.activeResult] : isRootView ? s.pillars[s.pillarActive] : null
        if (item) {
          const link = canonicalUrl(item.route)
          copyText(link).then((ok) => ok && showToast(shell.copied, link))
        } else doPrimaryCopy()
        return
      }
      if (mod || event.altKey) return
      if (!inInput && isTypingTarget(event.target)) return

      const move = (delta: number, count: number, set: (fn: (i: number) => number) => void) => {
        event.preventDefault()
        set((i) => Math.max(0, Math.min(count - 1, i + delta)))
      }

      if (s.isSearching) {
        if (key === 'ArrowDown') return move(1, s.results.length, setResultActive)
        if (key === 'ArrowUp') return move(-1, s.results.length, setResultActive)
        if (key === 'Enter' && !onControl) {
          const item = s.results[s.activeResult]
          if (item) {
            event.preventDefault()
            navigate(item.route, { anchor: item.anchor })
          }
          return
        }
        if (key === 'Escape') {
          event.preventDefault()
          updateQueryRef.current('')
          return
        }
      }

      if (key === 'Escape' && s.searchOpen) {
        event.preventDefault()
        closeSearch()
        return
      }

      if (key === 'Escape') {
        if (!isRootView) {
          event.preventDefault()
          navigate(parentOf(s.route))
        } else if (inInput) input.blur()
        return
      }

      if (isRootView && !s.isSearching && !s.searchOpen && (inInput || !onControl)) {
        if (key === 'ArrowDown') return move(1, s.pillars.length, setPillarActive)
        if (key === 'ArrowUp') return move(-1, s.pillars.length, setPillarActive)
        if (key === 'Enter') {
          event.preventDefault()
          navigate(s.pillars[s.pillarActive].route)
          return
        }
      }

      if (inInput) return
      if (key === '/') {
        event.preventDefault()
        if (isMobileLayout) openSearch()
        else input.focus()
        return
      }
      if (isMobileLayout) return
      // Typing anywhere starts a search: the keystroke lands in the freshly focused input
      if (key.length === 1 && key !== ' ') input.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, doPrimaryCopy, showToast, shell.copied, openSearch, closeSearch])

  /* ─── Shell ───────────────────────────────────────────────────────────────────────────────── */

  const accent = TINTS[tintOf(route)][isDark ? 'dark' : 'light']
  const notice = toast ? `${toast.main} — ${toast.sub}` : null
  const viewKey = `${route.view}:${'id' in route ? route.id : 'key' in route ? route.key : ''}:${lang}`
  const copyButton = (
    <CopyButton
      state={primaryCopy.state}
      label={shell.copy}
      title={view.markdown ? shell.copyMd : shell.copyUrl}
      shell={shell}
      onCopy={doPrimaryCopy}
    />
  )

  return (
    <NavContext.Provider value={navigate}>
      <div
        className="tinted relative min-h-dvh w-full bg-solid text-fg md:flex md:h-dvh md:min-h-0 md:items-center md:justify-center md:overflow-hidden md:bg-canvas"
        style={{ '--c-accent': accent } as CSSProperties}
      >
        <AmbientCanvas isDark={isDark} />

        {/*
          Desktop: one immutable shell, identical size and position on every route; only its centre
          viewport scrolls. Mobile: the device screen is the shell — a sticky top bar over a natively
          scrolling document.
        */}
        <div
          data-shell
          className="shell relative flex min-h-dvh w-full flex-col md:grid md:h-[min(620px,84dvh)] md:min-h-0 md:w-[min(880px,92vw)] md:grid-rows-[auto_minmax(0,1fr)_auto] md:bg-surface md:backdrop-blur-md"
        >
          <TopBar
            route={route}
            shell={shell}
            notice={notice}
            copy={copyButton}
            onOpenSearch={openSearch}
            controls={<Toggles isDark={isDark} ui={ui} shell={shell} onToggleTheme={toggleTheme} onToggleLang={toggleLang} />}
          />

          <main ref={viewportRef} tabIndex={-1} aria-label={pathString(route)} className="viewport flex-1 outline-none md:min-h-0 md:overflow-y-auto">
            {resultsInViewport && (
              <SearchResults
                shell={shell}
                query={query}
                groups={groups}
                active={activeResult}
                onActivate={setResultActive}
                onOpen={() => setQuery('')}
              />
            )}
            <div key={viewKey} hidden={resultsInViewport} className={`animate-fade-in ${isRoot ? 'md:h-full' : ''}`}>
              {view.node}
            </div>
          </main>

          <BottomBar
            route={route}
            shell={shell}
            inputRef={inputRef}
            query={query}
            onQuery={updateQuery}
            activeOption={results.length ? `opt-${activeResult}` : undefined}
            copy={copyButton}
          />
        </div>

        {searchOpen && (
          <SearchOverlay
            shell={shell}
            inputRef={overlayInputRef}
            query={query}
            onQuery={updateQuery}
            groups={groups}
            active={activeResult}
            onActivate={setResultActive}
            pillars={pillars}
            onClose={closeSearch}
          />
        )}
      </div>
    </NavContext.Provider>
  )
}
