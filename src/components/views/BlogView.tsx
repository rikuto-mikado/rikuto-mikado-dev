import type { BlogPost, UpcomingPost } from '../../data/blogPosts'
import type { UiText } from '../../data/translations'
import { useListKeys } from '../../hooks/useListKeys'
import { useNavigate } from '../../lib/navContext'
import type { Route } from '../../lib/router'
import { pad2 } from '../../lib/content'
import { DocBody, DocTitle, ParentRow, Row, SectionHeading } from '../doc/Doc'
import Link from '../shell/Link'

interface BlogViewProps {
  ui: UiText
  posts: BlogPost[]
  upcoming: UpcomingPost[]
}

/**
 * blog/: published essays (with a quiet cross-link to the study log, now its own pillar), then
 * upcoming notices kept apart below a hairline.
 */
export default function BlogView({ ui, posts, upcoming }: BlogViewProps) {
  const navigate = useNavigate()
  const targets: Route[] = posts.map((post): Route => ({ view: 'essay', id: post.id }))
  const { active, setActive } = useListKeys(targets.length, (i) => navigate(targets[i]))
  const hover = (i: number) => () => active !== i && setActive(i)
  const focus = (i: number) => () => setActive(i)
  const shownIndex = Math.max(0, active)
  const shown = posts[shownIndex]

  return (
    <DocBody>
      <DocTitle title={ui.blogHeading} kicker={ui.navBlogSub}>
        <p className="prose-body mt-5 text-muted">{ui.blogLead}</p>
      </DocTitle>

      <div className="md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-8">
        <ul className="border-t border-line pt-1">
          <ParentRow to={{ view: 'root' }} />
          {posts.map((post, index) => (
            <Row
              key={post.id}
              to={targets[index]}
              index={index}
              num={index + 1}
              isActive={active === index}
              onHover={hover(index)}
              onFocus={focus(index)}
            >
              <span className="line-clamp-2 text-[14px] leading-snug text-fg">{post.title}</span>
              <span className="mt-1 block truncate font-mono text-[11px] text-muted">
                {post.date} · {post.category}
              </span>
            </Row>
          ))}
          <li className="mt-1 border-t border-line-soft pt-3">
            <Link
              to={{ view: 'study-log' }}
              className="group inline-flex items-center gap-2 py-1 font-mono text-[11px] text-muted transition-colors duration-100 hover:text-fg"
            >
              <span>see also</span>
              <span className="text-body transition-colors duration-100 group-hover:text-accent">study-log.log</span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        </ul>

        {/* Live preview of the highlighted essay; fixed height (above the tallest, 346px) so switching never shifts the scroll */}
        <aside aria-hidden="true" className="mount hidden self-start overflow-hidden border border-line px-4 py-3.5 md:sticky md:top-0 md:block md:h-[368px]">
          {shown && (
            <div key={shown.id} className="animate-fade-in">
              <p className="flex items-baseline justify-between gap-3 border-b border-line-soft pb-2.5 font-mono text-[10.5px] text-muted">
                <span>{`${pad2(shownIndex + 1)} / ${pad2(posts.length)}`}</span>
                <span className="tabular-nums">{shown.date}</span>
              </p>
              <p className="mt-3.5 font-mono text-[11px] text-accent">{shown.category}</p>
              <p className="mt-1.5 text-[15px] font-medium leading-snug text-fg">{shown.title}</p>
              <p className="mt-3 line-clamp-6 text-[13px] leading-[1.75] text-body">{shown.excerpt}</p>
              <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t border-line-soft pt-2.5 font-mono text-[10.5px] text-muted">
                {shown.tags.map((tag) => (
                  <span key={tag}>#{tag.replace(/\s+/g, '-').toLowerCase()}</span>
                ))}
              </p>
            </div>
          )}
        </aside>
      </div>

      {upcoming.length > 0 && (
        <>
          <SectionHeading aside={ui.comingSoon}>{ui.upcomingLabel}</SectionHeading>
          <ul className="space-y-5">
            {upcoming.map((post) => (
              <li key={post.title} className="border-l border-dashed border-line pl-4">
                <p className="text-sm text-body">{post.title}</p>
                <p className="mt-1 max-w-[66ch] text-[13px] leading-relaxed text-muted">{post.excerpt}</p>
                {post.status && <p className="mt-1.5 font-mono text-[11px] text-muted">{post.status}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </DocBody>
  )
}
