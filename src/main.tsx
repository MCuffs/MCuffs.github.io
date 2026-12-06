import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import IntroChat from './IntroChat'
import App from './App'
import Planning from './pages/Planning'
import Ax from './pages/Ax'
import './styles.css'
import { initAnalytics } from './analytics'

const path = window.location.pathname.replace(/\/+$/, '').replace(/\/index\.html$/, '')
if (!path && /^#(work|perspective|projects|strategy|planning|talks|career)$/.test(location.hash)) {
  location.replace('/portfolio/' + location.search + location.hash)
}
const Page = path.endsWith('/planning') ? Planning : path.endsWith('/ax') ? Ax : path === '/portfolio' ? App : IntroChat

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)

initAnalytics()
