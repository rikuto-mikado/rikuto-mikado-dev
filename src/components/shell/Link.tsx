import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { useNavigate } from '../../lib/navContext'
import type { Route } from '../../lib/router'
import { toPath } from '../../lib/router'

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: Route
  anchor?: string
}

/** A real link (new tab, copy link address all work) that navigates in place on a plain click. */
export default function Link({ to, anchor, onClick, ...rest }: LinkProps) {
  const navigate = useNavigate()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(to, { anchor })
  }

  return <a href={toPath(to)} onClick={handleClick} {...rest} />
}
