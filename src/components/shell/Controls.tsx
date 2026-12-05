import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { ShellText } from '../../data/shellText'
import type { UiText } from '../../data/translations'
import { IS_JAPANESE_AVAILABLE } from '../../config'

/** `[label]` control in the pixel face: the only button style the shell uses. */
export function BracketButton({ children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      type="button"
      className={`group inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center whitespace-nowrap font-pixel md:min-h-0 md:min-w-0 text-xs leading-none text-muted transition-colors duration-100 ${className}`}
      {...rest}
    >
      [<span className="text-fg transition-colors duration-100 group-hover:text-accent">{children}</span>]
    </button>
  )
}

interface TogglesProps {
  isDark: boolean
  ui: UiText
  shell: ShellText
  onToggleTheme: () => void
  onToggleLang: () => void
}

/** Theme (■ dark / □ light) and language (EN / JA). */
export function Toggles({ isDark, ui, shell, onToggleTheme, onToggleLang }: TogglesProps) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 md:gap-2">
      <BracketButton onClick={onToggleTheme} aria-label={isDark ? shell.toLight : shell.toDark} title={isDark ? shell.toLight : shell.toDark}>
        {isDark ? '■' : '□'}
      </BracketButton>
      <BracketButton
        onClick={onToggleLang}
        aria-label={IS_JAPANESE_AVAILABLE ? ui.langSwitchLabel : '日本語版は準備中です (Under Review)'}
        title={IS_JAPANESE_AVAILABLE ? ui.langSwitchHint : 'Japanese (Soon)'}
      >
        {ui.currentLangCode}
      </BracketButton>
    </div>
  )
}

type CopyState = 'idle' | 'copied' | 'failed'

interface CopyButtonProps {
  state: CopyState
  label: string
  title: string
  shell: ShellText
  onCopy: () => void
}

/** `[copy]` that briefly turns into a quiet `copied ✓`. */
export function CopyButton({ state, label, title, shell, onCopy }: CopyButtonProps) {
  return (
    <span aria-live="polite" className="inline-flex">
      {state === 'idle' ? (
        <BracketButton onClick={onCopy} title={title} aria-label={title}>
          {label}
        </BracketButton>
      ) : (
        <span className={`whitespace-nowrap font-pixel text-xs leading-none ${state === 'copied' ? 'punch' : 'text-muted'}`}>
          {state === 'copied' ? shell.copied : shell.copyFailed}
        </span>
      )}
    </span>
  )
}
