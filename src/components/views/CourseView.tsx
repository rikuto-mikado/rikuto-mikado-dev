import type { ReactNode } from 'react'
import type { ShellText } from '../../data/shellText'
import type { CourseItem, UiText } from '../../data/translations'
import { certImages } from '../../data/images'
import { useCopy } from '../../lib/clipboard'
import { figureName } from '../../lib/content'
import { courseSlug } from '../../lib/router'
import { DocBody, DocTitle, Figure, PrevNext, SpecTable } from '../doc/Doc'
import { CopyButton } from '../shell/Controls'

interface CourseViewProps {
  course: CourseItem
  courses: CourseItem[]
  ui: UiText
  shell: ShellText
}

/** about/courses/<slug>.md: one credential with its certificate mounted below. */
export default function CourseView({ course, courses, ui, shell }: CourseViewProps) {
  const { state, copy } = useCopy()
  const isDiploma = course.kind === 'diploma'
  const index = courses.indexOf(course)
  const prev = courses[index - 1]
  const next = courses[index + 1]

  const idRow: [string, ReactNode] = course.certificateId
    ? [
        ui.certId,
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="break-all">{course.certificateId}</span>
          <CopyButton state={state} label={shell.copyId} title={shell.copyId} shell={shell} onCopy={() => copy(course.certificateId ?? '')} />
        </span>,
      ]
    : [ui.verification, course.verification ?? '—']

  return (
    <DocBody>
      <DocTitle
        title={course.title}
        kicker={`${isDiploma ? ui.diplomaAward : ui.certCompletion} · ${course.category}`}
        aside={course.date}
      />

      <SpecTable
        rows={[
          [isDiploma ? ui.institution : ui.instructor, course.instructor],
          ['Platform', course.platform],
          [ui.date, course.date],
          [ui.length, course.hours],
          idRow,
        ]}
      />

      {course.note && <p className="prose-body mt-8">{course.note}</p>}

      <Figure
        src={certImages[course.imageKey]}
        alt={`${course.title} — ${isDiploma ? ui.diplomaAward : ui.certCompletion}`}
        caption={`fig.01 — ${figureName('cert', courseSlug(course.imageKey))}`}
        ratio="aspect-[4/3]"
        fit="contain"
        zoomable
        zoomLabels={shell}
        className="mt-10"
      />

      <PrevNext
        prev={prev && { to: { view: 'course', key: prev.imageKey }, label: prev.title, caption: 'prev' }}
        next={next && { to: { view: 'course', key: next.imageKey }, label: next.title, caption: 'next' }}
      />
    </DocBody>
  )
}
