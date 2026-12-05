import { CONTACT_EMAIL } from '../../config'
import type { ShellText } from '../../data/shellText'
import type { SocialLink } from '../../data/socialLinks'
import type { UiText } from '../../data/translations'
import { useCopy } from '../../lib/clipboard'
import { displayUrl } from '../../lib/content'
import { DocBody, DocTitle } from '../doc/Doc'
import { CopyButton } from '../shell/Controls'

interface ContactViewProps {
  ui: UiText
  shell: ShellText
  links: SocialLink[]
}

function ContactRow({ label, href, text, copyValue, shell, external }: {
  label: string
  href: string
  text: string
  copyValue: string
  shell: ShellText
  external?: boolean
}) {
  const { state, copy } = useCopy()
  return (
    <div className="grid grid-cols-[6.5rem_1fr_auto] items-baseline gap-x-4 border-t border-line-soft py-3 first:border-t-0 sm:grid-cols-[9rem_1fr_auto]">
      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className="min-w-0">
        <a
          href={href}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="break-all font-mono text-[13px] text-fg underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          {text}
          {external && <span aria-hidden="true"> ↗</span>}
          {external && <span className="sr-only"> ({shell.opensNewTab})</span>}
        </a>
      </dd>
      <dd>
        <CopyButton state={state} label={shell.copy} title={`${shell.copy} ${label}`} shell={shell} onCopy={() => copy(copyValue)} />
      </dd>
    </div>
  )
}

/** contact.txt: a key–value sheet with one-click copy on every handle. */
export default function ContactView({ ui, shell, links }: ContactViewProps) {
  return (
    <DocBody>
      <DocTitle title={ui.lettersTitle} kicker={ui.footerContact} />
      <p className="prose-body mb-8">{ui.lettersText}</p>

      <dl className="mount border border-line px-4">
        <ContactRow label={shell.email} href={`mailto:${CONTACT_EMAIL}`} text={CONTACT_EMAIL} copyValue={CONTACT_EMAIL} shell={shell} />
        {links.map((link) => (
          <ContactRow
            key={link.name}
            label={link.name}
            href={link.url}
            text={displayUrl(link.url)}
            copyValue={link.url}
            shell={shell}
            external
          />
        ))}
        <div className="grid grid-cols-[6.5rem_1fr] gap-x-4 border-t border-line-soft py-3 sm:grid-cols-[9rem_1fr]">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">{shell.location}</dt>
          <dd className="font-mono text-[13px] text-fg">{ui.locationText}</dd>
        </div>
      </dl>

      <p className="mt-12 font-mono text-[11px] text-muted">{ui.copyright}</p>
    </DocBody>
  )
}
