// /cms 화면에 쓰는 방문 기록을 AE에서 받아 와 암호화해 public/cms/data.json 으로 저장한다.
// 실행: npm run cms:update   (로컬 테스트 기록까지 넣어 화면만 확인할 때는 -- --include-local)
// 비밀번호는 저장소에 넣지 않는다. 환경 변수 CMS_PASS 또는 저장소 밖으로 나가지 않는 .cms-pass 파일에서 읽는다.
import { execFileSync } from 'node:child_process'
import { pbkdf2Sync, randomBytes, createCipheriv } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = resolve(ROOT, 'public/cms/data.json')
const PROJECT_ID = '103'
const SITE = 'portfolio'
const DAYS = 90
const ITERATIONS = 600000
const includeLocal = process.argv.includes('--include-local')

const EVENTS = ['ta_pageview', 'ta_page_hide', 'section_view', 'tab_view', 'nav_click', 'page_link_click', 'outbound_click', 'demo_replay']
const PROPS = [
  '#event_time', '#zone_offset', '#distinct_id', '#session_id', '#country', '#os', '#browser', '#duration',
  'site', 'env', 'is_automated', 'page_name', 'platform', 'referrer_group',
  'section', 'section_order', 'tab_name', 'target_section', 'target_page', 'target_tab', 'link_text', 'link_kind', 'link_host',
]

function password() {
  if (process.env.CMS_PASS) return process.env.CMS_PASS
  const file = resolve(ROOT, '.cms-pass')
  if (existsSync(file)) return readFileSync(file, 'utf8').trim()
  throw new Error('비밀번호가 없습니다. CMS_PASS 환경 변수나 .cms-pass 파일을 준비해 주세요.')
}

const pad = (n) => String(n).padStart(2, '0')
const stamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

function query(event, start, end) {
  const definition = {
    event,
    time_range: { mode: 'absolute', start_time: stamp(start), end_time: stamp(end) },
    properties: PROPS,
    sort: [{ field: '#event_time', order: 'asc' }],
  }
  const out = execFileSync(
    'ae-cli',
    ['analysis', 'event-detail', 'run', '-p', PROJECT_ID, '--preview-rows', '1000', '--use-cache', 'false', '--definition', JSON.stringify(definition)],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 },
  )
  const body = JSON.parse(out.slice(out.indexOf('{')))
  if (!body.ok) throw new Error(`${event} 조회 실패: ${JSON.stringify(body.error).slice(0, 300)}`)
  const data = body.data
  // 한 번에 다 못 받았으면 기간을 반으로 나눠 다시 받는다
  if (data.has_more) {
    const mid = new Date((start.getTime() + end.getTime()) / 2)
    return [...query(event, start, mid), ...query(event, new Date(mid.getTime() + 1000), end)]
  }
  return data.items
}

const val = (v) => (v === undefined || v === null || v === '-' ? '' : String(v))

// 기록 시각은 방문자 기기 시간이라, 한국 시간으로 맞춘다
function toKst(time, zone) {
  const offset = Number(zone)
  const base = Date.parse(time.replace(' ', 'T').slice(0, 19) + 'Z')
  if (!Number.isFinite(base)) return ''
  const shift = Number.isFinite(offset) ? 9 - offset : 0
  return new Date(base + shift * 3600000).toISOString().slice(0, 19).replace('T', ' ')
}

const end = new Date()
const start = new Date(end.getTime() - DAYS * 86400000)
start.setHours(0, 0, 0, 0)
// 기기 시간이 한국보다 앞선 방문도 빠지지 않게 끝 시각을 하루 넉넉히 잡는다
const queryEnd = new Date(end.getTime() + 86400000)

const visitors = new Map()
const sessions = new Map()
const idOf = (map, key) => {
  if (!map.has(key)) map.set(key, map.size)
  return map.get(key)
}

const rows = []
let skippedLocal = 0
for (const event of EVENTS) {
  for (const item of query(event, start, queryEnd)) {
    if (item.site !== SITE) continue
    const local = item.env !== '운영'
    if (local && !includeLocal) {
      skippedLocal += 1
      continue
    }
    const t = toKst(val(item['#event_time']), item['#zone_offset'])
    if (!t) continue
    const row = {
      t,
      e: event,
      v: idOf(visitors, val(item['#distinct_id'])),
      s: idOf(sessions, val(item['#session_id']) || `v${val(item['#distinct_id'])}`),
      a: item.is_automated === true || item.is_automated === 'true' ? 1 : 0,
      p: val(item.page_name),
      pl: val(item.platform),
      r: val(item.referrer_group),
      c: val(item['#country']),
      os: val(item['#os']),
    }
    if (event === 'ta_page_hide') row.d = Number(item['#duration']) || 0
    if (event === 'section_view') {
      row.x = val(item.section)
      row.o = Number(item.section_order) || 0
    }
    if (event === 'tab_view' || event === 'demo_replay') row.x = val(item.tab_name)
    if (event === 'nav_click') row.x = val(item.target_section)
    if (event === 'page_link_click') {
      row.x = val(item.target_page)
      row.y = val(item.link_text)
    }
    if (event === 'outbound_click') {
      row.x = val(item.link_kind)
      row.y = val(item.link_host)
    }
    rows.push(row)
  }
}
rows.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0))

const payload = JSON.stringify({
  generated: toKst(new Date().toISOString().slice(0, 19).replace('T', ' '), 0),
  days: DAYS,
  includesLocal: includeLocal,
  rows,
})

const salt = randomBytes(16)
const iv = randomBytes(12)
const key = pbkdf2Sync(password(), salt, ITERATIONS, 32, 'sha256')
const cipher = createCipheriv('aes-256-gcm', key, iv)
const sealed = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final(), cipher.getAuthTag()])

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, JSON.stringify({ v: 1, n: ITERATIONS, s: salt.toString('base64'), i: iv.toString('base64'), d: sealed.toString('base64') }))
console.log(`기록 ${rows.length}건, 방문자 ${visitors.size}명 저장 (로컬 테스트 제외 ${skippedLocal}건)${includeLocal ? ' · 로컬 테스트 포함본' : ''}`)
