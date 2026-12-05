import type { ShellText } from '../../data/shellText'
import { fill } from '../../data/shellText'
import type { GroupKey, SearchItem } from '../../lib/search'
import Link from './Link'

const GROUP_LABEL: Record<GroupKey, keyof ShellText> = {
  sections: 'groupSections',
  projects: 'groupProjects',
  essays: 'groupEssays',
  credentials: 'groupCredentials',
  trajectory: 'groupTrajectory',
  studyLog: 'groupStudyLog',
}

interface SearchResultsProps {
  shell: ShellText
  query: string
  groups: { group: GroupKey; items: SearchItem[] }[]
  active: number
  onActivate: (index: number) => void
  onOpen: () => void
}

/** Live results for the bottom-bar query, shown in the centre viewport from any view. */
export default function SearchResults({ shell, query, groups, active, onActivate, onOpen }: SearchResultsProps) {
  const count = groups.reduce((sum, g) => sum + g.items.length, 0)
  // Index of each group's first item in the flat, keyboard-navigable list
  const offsets = groups.map((_, g) => groups.slice(0, g).reduce((sum, prev) => sum + prev.items.length, 0))

  return (
    <div className="px-3 py-4 md:px-5">
      {count === 0 ? (
        <p className="px-3 py-6 font-mono text-xs text-muted">{fill(shell.noResults, { q: query.trim() })}</p>
      ) : (
        <div id="search-results" role="listbox" aria-label={shell.searchLabel}>
          {groups.map(({ group, items }, g) => (
            <div key={group} role="group" aria-label={shell[GROUP_LABEL[group]]} className="mb-2">
              <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{shell[GROUP_LABEL[group]]}</p>
              <ul role="presentation">
                {items.map((item, j) => {
                  const i = offsets[g] + j
                  const isActive = i === active
                  return (
                    <li key={item.id} id={`opt-${i}`} role="option" aria-selected={isActive}>
                      <Link
                        to={item.route}
                        anchor={item.anchor}
                        tabIndex={-1}
                        onClick={onOpen}
                        onMouseMove={() => !isActive && onActivate(i)}
                        data-active={isActive ? 'true' : undefined}
                        className="bar flex min-h-12 items-center gap-3 px-3 py-2 transition-colors duration-100"
                      >
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate ${item.group === 'sections' ? 'font-pixel text-xs' : 'text-sm'} text-fg`}>
                            {item.label}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">{item.sub}</span>
                        </span>
                        <span aria-hidden="true" className={`shrink-0 font-mono text-xs ${isActive ? 'text-fg' : 'text-muted'}`}>
                          →
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
