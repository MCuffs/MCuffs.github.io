import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Planning from './pages/Planning'
import Ax from './pages/Ax'
import './styles.css'
import { initAnalytics } from './analytics'

const path = window.location.pathname.replace(/\/+$/, '').replace(/\/index\.html$/, '')
// 첫 주소(/)와 /portfolio/ 모두 메인 화면을 바로 보여 준다
const Page = path.endsWith('/planning') ? Planning : path.endsWith('/ax') ? Ax : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)

initAnalytics()
