import type { CrossroadsRoute, TimelineItem, UiText } from '../../data/translations'
import { pad2 } from '../../lib/content'
import { DocBody, DocTitle, SectionHeading } from '../doc/Doc'

interface TrajectoryViewProps {
  ui: UiText
  events: TimelineItem[]
  routes: CrossroadsRoute[]
}

function Status({ item, ui }: { item: TimelineItem; ui: UiText }) {
  if (item.isCurrent)
    return (
      <span className="punch inline-flex items-center gap-1.5 font-pixel text-[10px]">
        <span aria-hidden="true" className="lamp live-dot" />
        {ui.statusCurrent}
      </span>
    )
  if (item.isTentative)
    return <span className="border border-dashed border-line px-1.5 py-0.5 font-pixel text-[10px] text-muted">{ui.statusTentative}</span>
  if (item.isUpcoming) return <span className="font-pixel text-[10px] text-muted">{ui.statusRoadmap}</span>
  return null
}

/** trajectory.log: the roadmap in chronological order along one 1px rail, then the crossroads. */
export default function TrajectoryView({ ui, events, routes }: TrajectoryViewProps) {
  // Data is newest-first; the log reads oldest-first, keeping the original index for search anchors
  const chronological = events.map((item, index) => ({ item, index })).reverse()
  const phaseOrder = chronological.filter(({ item }) => item.phase).map(({ index }) => index)
  const phaseNo = (index: number) => phaseOrder.indexOf(index) + 1

  return (
    <DocBody>
      <DocTitle title={ui.trajectoryHeading}>
        <p className="prose-body mt-5 text-muted">{ui.trajectoryLead}</p>
      </DocTitle>

      <ol className="relative ml-1 border-l border-line">
        {chronological.map(({ item, index }) => {
          const dot = item.isCurrent ? 'bg-accent live-dot shadow-[0_0_10px_var(--c-accent)]' : item.isUpcoming ? 'bg-solid border border-muted' : 'bg-muted'
          return [
            item.phase && (
              <li key={`phase-${index}`} className="relative pb-8 pl-6 pt-2">
                <span aria-hidden="true" className="absolute -left-[5px] top-[11px] h-[9px] w-[9px] border border-accent bg-solid" />
                <p className="font-mono text-[11px] tabular-nums text-accent">
                  <span className="mr-2 font-pixel text-[10px] text-muted">P{pad2(phaseNo(index))}</span>
                  {item.phase.period}
                </p>
                <h2 className="mt-1 font-pixel text-[13px] leading-snug text-fg">{item.phase.title}</h2>
              </li>
            ),
            <li key={index} id={`t-${index}`} className="relative scroll-mt-16 pb-10 pl-6">
              <span aria-hidden="true" className={`absolute -left-[3.5px] top-[5px] h-[7px] w-[7px] ${dot}`} />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-mono text-[11px] tabular-nums text-fg">{item.period}</span>
                {item.duration && <span className="font-mono text-[11px] text-muted">{item.duration}</span>}
                <Status item={item} ui={ui} />
              </div>
              <h3 className="mt-2 text-[15px] font-semibold leading-snug text-fg">{item.title}</h3>
              <p className="mt-1 font-mono text-[11px] leading-relaxed text-muted">
                {[item.category, item.location].filter(Boolean).join(' · ')}
              </p>
              <div
                className={`mt-3 ${item.isTentative ? 'fogged' : ''}`}
                tabIndex={item.isTentative ? 0 : undefined}
                aria-label={item.isTentative ? `${ui.statusTentative}: ${item.title}` : undefined}
              >
                <p className="prose-body text-[14.5px]">{item.narrative}</p>
                {item.details && item.details.length > 0 && (
                  <ul className="mt-3 max-w-[66ch] space-y-1 text-sm leading-relaxed text-body">
                    {item.details.map((detail) => (
                      <li key={detail} className="flex gap-2.5">
                        <span aria-hidden="true" className="font-mono text-muted">
                          –
                        </span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>,
          ]
        })}
      </ol>

      <SectionHeading id="crossroads" aside={ui.statusConsidering}>
        {ui.crossroadsTitle}
      </SectionHeading>
      <p className="font-mono text-[11px] text-muted">{ui.crossroadsPeriod}</p>
      <p className="prose-body mt-2 mb-6">{ui.crossroadsLead}</p>

      <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
        {routes.map((route) => (
          <section key={route.id} className="mount p-5">
            <p className="font-pixel text-xs text-accent">{route.id}</p>
            <h3 className="mt-2 text-sm font-semibold leading-snug text-fg">{route.title}</h3>
            <p className="mt-1 font-mono text-[11px] text-muted">{route.timing}</p>
            <ul className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-body">
              {route.points.map((point) => (
                <li key={point} className="flex gap-2.5">
                  <span aria-hidden="true" className="font-mono text-muted">
                    –
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-5 font-mono text-[11px] text-muted">{ui.crossroadsFooter}</p>
    </DocBody>
  )
}
