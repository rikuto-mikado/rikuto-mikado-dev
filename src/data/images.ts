import type { CertImageKey } from './translations'
import certFullstackWeb from '../assets/cert-fullstack-web.webp'
import certIndianCooking from '../assets/cert-indian-cooking.webp'
import certMba from '../assets/cert-mba.webp'
import certPythonBootcamp from '../assets/cert-python-bootcamp.webp'
import certPythonMega from '../assets/cert-python-mega.webp'
import certSqlBootcamp from '../assets/cert-sql-bootcamp.webp'

export const certImages: Record<CertImageKey, string> = {
  pythonBootcamp: certPythonBootcamp,
  fullstackWeb: certFullstackWeb,
  pythonMega: certPythonMega,
  indianCooking: certIndianCooking,
  mba: certMba,
  sqlBootcamp: certSqlBootcamp,
}
