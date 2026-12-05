import portraitImg from '../../assets/about-portrait.webp'
import { profileAttributes } from '../../data/profile'
import type { ShellText } from '../../data/shellText'
import type { CourseItem, UiText } from '../../data/translations'
import { PORTRAIT_CROP, pad2 } from '../../lib/content'
import { DocBody, DocTitle, Media, SectionHeading, SpecTable } from '../doc/Doc'
import Link from '../shell/Link'

interface AboutViewProps {
  ui: UiText
  shell: ShellText
  courses: CourseItem[]
}

/**
 * about.md: a Profile ID header (portrait beside name, location, role and specialties), the bio at
 * full reading measure, the profile spec table, then credentials below a hairline.
 */
export default function AboutView({ ui, shell, courses }: AboutViewProps) {
  return (
    <DocBody>
      <DocTitle title={ui.aboutHeading} />

      {/* Profile ID header: always horizontal, the portrait mounted flush beside the identity lines */}
      <section aria-label={ui.aboutPhotoName} className="mount flex items-start gap-4 border border-line p-3 sm:gap-6 sm:p-4">
        <Media
          src={portraitImg}
          alt={ui.aboutPhotoName}
          ratio="aspect-square"
          position={PORTRAIT_CROP}
          inspectable
          eager
          className="w-[84px] shrink-0 sm:w-[116px]"
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-pixel text-[15px] leading-tight text-fg sm:text-[17px]">{ui.aboutPhotoName}</span>
            <span aria-hidden="true" className="hidden shrink-0 font-pixel text-[10px] text-muted sm:inline">
              id.01
            </span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-muted">
            <span aria-hidden="true" className="lamp" />
            {ui.locationText}
          </p>
          <p className="mt-2.5 border-t border-line-soft pt-2.5 text-[13px] leading-snug text-body sm:text-[13.5px]">{ui.heroBadge}</p>
          <ul aria-label={ui.specialtiesLabel} className="mt-3 flex flex-wrap gap-1.5">
            {[ui.aboutBadge1, ui.aboutBadge2].map((badge) => (
              <li key={badge} className="border border-line px-1.5 py-[3px] font-mono text-[10.5px] leading-snug text-fg">
                {badge}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The bio at full readable measure */}
      <div className="prose-body mt-9">
        <p>{ui.heroLead}</p>
        <blockquote className="my-6 border-l border-accent pl-5 text-fg">{ui.aboutQuote}</blockquote>
        <p>{ui.aboutP1}</p>
        <p>{ui.aboutP2}</p>
        <p>{ui.aboutP3}</p>
      </div>

      <SectionHeading>{shell.profile}</SectionHeading>
      <SpecTable
        rows={profileAttributes.map(([name, value]) => [
          name,
          Array.isArray(value) ? (
            <ul>
              {value.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          ) : (
            value
          ),
        ])}
      />

      <SectionHeading id="credentials">
        {ui.coursesHeading}
      </SectionHeading>
      <p className="mb-4 max-w-[66ch] text-sm leading-relaxed text-muted">{ui.coursesLead}</p>
      {/* Credentials as a scannable index; each certificate is shown only on its own page */}
      <ul className="mount border border-line px-2">
        {courses.map((course, index) => (
          <li key={course.imageKey} className={index > 0 ? 'border-t border-line-soft' : ''}>
            <Link
              to={{ view: 'course', key: course.imageKey }}
              className="bar group flex items-center gap-3 px-3 py-3 transition-colors duration-100"
            >
              <span aria-hidden="true" className="w-5 shrink-0 font-pixel text-[10px] text-muted transition-colors duration-100 group-hover:text-accent">
                {pad2(index + 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-snug text-fg">{course.title}</span>
                <span className="mt-1 block truncate font-mono text-[11px] text-muted">
                  {course.kind === 'diploma' ? course.instructor : course.platform}
                   · 
                  {course.category}
                </span>
              </span>
              <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-muted sm:inline">{course.date}</span>
              <span aria-hidden="true" className="shrink-0 font-mono text-xs text-muted transition-colors duration-100 group-hover:text-fg">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </DocBody>
  )
}
