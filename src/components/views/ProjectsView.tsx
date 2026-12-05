import type { ProjectItem, UiText } from '../../data/translations'
import { useListKeys } from '../../hooks/useListKeys'
import { useNavigate } from '../../lib/navContext'
import { pad2 } from '../../lib/content'
import { DocBody, DocTitle, ParentRow, Row } from '../doc/Doc'

interface ProjectsViewProps {
  ui: UiText
  projects: ProjectItem[]
}

/** projects/: numbered list on the left; the highlighted project's overview and stack on the right (desktop). */
export default function ProjectsView({ ui, projects }: ProjectsViewProps) {
  const navigate = useNavigate()
  const { active, setActive } = useListKeys(projects.length, (i) => navigate({ view: 'project', id: projects[i].id }))
  const shown = projects[Math.max(0, active)]

  return (
    <DocBody>
      <DocTitle title={ui.projectsHeading} kicker={ui.navProjectsSub} />

      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-8">
        <ul className="border-t border-line pt-1">
          <ParentRow to={{ view: 'root' }} />
          {projects.map((project, index) => (
            <Row
              key={project.id}
              to={{ view: 'project', id: project.id }}
              index={index}
              num={index + 1}
              isActive={active === index}
              onHover={() => active !== index && setActive(index)}
              onFocus={() => setActive(index)}
            >
              <span className="block truncate font-pixel text-[12.5px] leading-snug text-fg">{project.title}</span>
              <span className="mt-0.5 flex items-baseline justify-between gap-3 font-mono text-[11px] text-muted">
                <span className="truncate">{project.category}</span>
                <span className="shrink-0 tabular-nums">{project.period}</span>
              </span>
            </Row>
          ))}
        </ul>

        {/*
          Live preview of the highlighted project. Fixed height (above the tallest item, 429px) so
          switching items never changes the viewport's scrollHeight or nudges the scroll position.
        */}
        {shown && (
          <aside aria-hidden="true" className="mount hidden self-start overflow-hidden border border-line px-4 py-3.5 md:sticky md:top-0 md:block md:h-[448px]">
            <div key={shown.id} className="animate-fade-in">
              <p className="flex items-baseline justify-between gap-3 border-b border-line-soft pb-2.5 font-mono text-[10.5px] text-muted">
                <span>{`${pad2(projects.indexOf(shown) + 1)} / ${pad2(projects.length)}`}</span>
                <span className="tabular-nums">{shown.period}</span>
              </p>
              <p className="mt-3.5 font-pixel text-[15px] leading-snug text-fg">{shown.title}</p>
              <p className="mt-1.5 font-mono text-[11px] text-accent">{shown.category}</p>
              <p className="mt-3.5 line-clamp-5 text-[13px] leading-[1.75] text-body">{shown.description}</p>
              <dl className="mt-4 border-t border-line-soft">
                {shown.stack.slice(0, 4).map((row) => (
                  <div key={row.label} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 border-b border-line-soft py-1.5">
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">{row.label}</dt>
                    <dd className="font-mono text-[11.5px] leading-relaxed text-fg">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 flex gap-5 font-mono text-[11px] text-muted">
                <span>github ↗</span>
                {shown.demoUrl && <span>live demo ↗</span>}
              </p>
            </div>
          </aside>
        )}
      </div>
    </DocBody>
  )
}
