// AE(ThinkingData) 방문 수집 코드
// 프로젝트: ae-demo 103 「ms 테스트 프로젝트」, site 값은 "portfolio"
// 방문자가 누구인지 알 수 있는 정보(이름, 연락처, 입력 내용)는 보내지 않는다.

type Props = Record<string, string | number | boolean | string[]>
type TA = {
  init: (config: Record<string, unknown>) => void
  quick: (name: string) => void
  track: (name: string, props?: Props) => void
}

declare global {
  interface Window {
    thinkingdata?: TA
  }
}

const SECTION_ORDER: Record<string, number> = { hero: 1, clients: 2, work: 3, planning: 4, projects: 5, talks: 6, career: 7 }

function pageName() {
  const path = window.location.pathname.replace(/\/+$/, '').replace(/\/index\.html$/, '')
  if (path.endsWith('/planning')) return '제품 기획'
  if (path.endsWith('/ax')) return 'AX 프로젝트'
  return '메인'
}

// 유입 경로 묶음: 주소 전체 대신 어디서 왔는지만 본다
// 사이트 안에서 페이지를 옮겨도 처음 들어온 경로가 유지되도록 탭(세션) 단위로 기억한다
function referrerGroup() {
  const KEY = 'pf_entry_source'
  try {
    const saved = window.sessionStorage.getItem(KEY)
    if (saved) return saved
  } catch {
    /* 저장소를 못 쓰면 매번 새로 계산한다 */
  }
  const group = currentReferrerGroup()
  const entry = group === '사이트 안 이동' ? '직접 접속' : group
  try {
    window.sessionStorage.setItem(KEY, entry)
  } catch {
    /* 무시 */
  }
  return entry
}

function currentReferrerGroup() {
  let host = ''
  try {
    host = document.referrer ? new URL(document.referrer).hostname : ''
  } catch {
    host = ''
  }
  if (!host) return '직접 접속'
  if (host === window.location.hostname) return '사이트 안 이동'
  if (/google\.|naver\.|bing\.|daum\.|duckduckgo\.|yahoo\./.test(host)) return '검색'
  if (/linkedin\.|lnkd\.in/.test(host)) return 'LinkedIn'
  if (/github\./.test(host)) return 'GitHub'
  return '그 밖의 사이트'
}

// 누른 링크가 화면의 어느 구역에 있었는지
function areaOf(el: Element) {
  const box = el.closest('section[id], section, header, footer')
  if (!box) return '기타'
  if (box.id) return box.id
  if (box.classList.contains('pf-hero') || box.classList.contains('pd-hero')) return 'hero'
  if (box.classList.contains('pf-trust')) return 'clients'
  if (box.classList.contains('pd-panel')) return 'panel'
  return box.tagName.toLowerCase()
}

function whenReady(selector: string, run: () => void, tries = 30) {
  if (document.querySelector(selector)) return run()
  if (tries > 0) window.setTimeout(() => whenReady(selector, run, tries - 1), 100)
}

export function initAnalytics() {
  const ta = window.thinkingdata
  if (!ta) return

  // 자동 접속(봇) 표시: 확실한 신호만 본다. 값이 비어 있으면 사람으로 본다.
  const ua = navigator.userAgent || ''
  const autoSignal = navigator.webdriver
    ? 'webdriver'
    : /headless|bot|crawl|spider|lighthouse|preview|claude\//i.test(ua)
      ? 'ua'
      : /iphone|android.*mobile/i.test(ua) && Math.max(screen.width, screen.height) >= 1600
        ? '화면 크기 불일치'
        : ''
  let timeZone = ''
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  } catch {
    timeZone = ''
  }
  const host = window.location.hostname
  const page = pageName()

  try {
    ta.init({
      appId: 'bf3cbe2924d54178ac5f9b6fe100a98f',
      serverUrl: 'https://ae-demo-receiver.thinkingai.io',
      autoTrack: { pageShow: true, pageHide: true },
      // 초기화와 동시에 나가는 자동 이벤트에도 붙도록 공통 속성을 여기서 넣는다
      superProperties: {
        site: 'portfolio',
        page_name: page,
        platform: window.matchMedia('(max-width: 760px)').matches ? '모바일웹' : 'PC웹',
        referrer_group: referrerGroup(),
        is_automated: Boolean(autoSignal),
        auto_signal: autoSignal,
        browser_timezone: timeZone,
        env: host === 'localhost' || host === '127.0.0.1' ? '로컬 테스트' : '운영',
      },
      showLog: false,
    })
    // 페이지 조회
    ta.quick('autoTrack')
  } catch {
    return
  }

  const track = (name: string, props?: Props) => {
    try {
      ta.track(name, props ?? {})
    } catch {
      /* 수집 실패가 화면 동작을 막지 않게 한다 */
    }
  }

  // 구역 조회: 각 구역이 화면 가운데에 처음 들어올 때 한 번 (메인 페이지)
  if (page === '메인' && 'IntersectionObserver' in window) {
    whenReady('#career', () => {
      const nameOf = (el: Element) => el.id || (el.classList.contains('pf-trust') ? 'clients' : 'hero')
      const seen = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            const name = nameOf(entry.target)
            track('section_view', { section: name, section_order: SECTION_ORDER[name] ?? 0 })
            seen.unobserve(entry.target)
          })
        },
        // 긴 구역도 잡히도록 구역이 화면 가운데 띠에 걸치는 순간을 본다
        { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
      )
      document.querySelectorAll('.pf-hero, .pf-trust, #work, #planning, #projects, #talks, #career').forEach((el) => seen.observe(el))
    })
  }

  // 상세 페이지 탭 조회: 들어왔을 때 열린 탭과, 이후 바꾼 탭
  if (page !== '메인') {
    whenReady('[role=tablist]', () => {
      const list = document.querySelector('[role=tablist]')
      if (!list) return
      let last = ''
      const report = (how: string) => {
        const tab = list.querySelector('[role=tab][aria-selected=true]')
        if (!tab) return
        const id = tab.id.replace(/^tab-/, '')
        if (id === last) return
        last = id
        track('tab_view', { tab_id: id, tab_name: (tab.textContent || '').trim(), tab_trigger: how })
      }
      report('진입')
      new MutationObserver(() => report('전환')).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] })
    })
  }

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null
    if (!target || !target.closest) return

    // 데모 「다시 보기」
    const replay = target.closest('.pd-demo__replay')
    if (replay) {
      const tab = document.querySelector('[role=tab][aria-selected=true]')
      track('demo_replay', { tab_name: (tab?.textContent || '').trim() })
      return
    }

    const link = target.closest('a')
    if (!link) return
    const href = link.getAttribute('href') || ''
    const text = (link.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)
    const area = areaOf(link)

    if (href.startsWith('#')) {
      // 같은 페이지 안에서 구역으로 이동
      track('nav_click', { target_section: href.slice(1), link_text: text, click_area: area })
      return
    }
    let url: URL
    try {
      url = new URL(href, window.location.href)
    } catch {
      return
    }
    if (url.hostname === window.location.hostname) {
      // 메인과 상세 페이지 사이 이동
      const to = url.pathname.replace(/\/+$/, '')
      track('page_link_click', {
        target_page: to.endsWith('/planning') ? '제품 기획' : to.endsWith('/ax') ? 'AX 프로젝트' : '메인',
        target_tab: url.hash.replace('#', ''),
        link_text: text,
        click_area: area,
      })
      return
    }
    // 바깥 링크: GitHub, LinkedIn, 기사
    const kind = /github\.com/.test(url.hostname) ? 'GitHub' : /linkedin\.com/.test(url.hostname) ? 'LinkedIn' : '기사·외부 사이트'
    track('outbound_click', { link_kind: kind, link_host: url.hostname, link_url: url.href.slice(0, 200), link_text: text, click_area: area })
  })
}
