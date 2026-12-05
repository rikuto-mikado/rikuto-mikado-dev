import { createContext, useContext } from 'react'
import type { NavigateOptions, Route } from './router'

export type Navigate = (route: Route, options?: NavigateOptions) => void

export const NavContext = createContext<Navigate>(() => {})

export function useNavigate(): Navigate {
  return useContext(NavContext)
}
