import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, FolderOpen, MessageSquare, PanelLeft, Sparkles, SquarePen } from 'lucide-react'
import Strengths from './Strengths'
import './intro-chat.css'

const topics = [
  { title: '제품 기획', href: '/planning/', match: /기획|제품|로드맵|crm/i, answer: '정민수님은 AI 에이전트의 성과를 측정하는 제품을 기획했습니다. 검토 과정에서 별도 제품을 구매할 유인이 약하다는 의견을 듣고, 기존 분석 제품에 포함할 기능과 별도로 제공할 범위를 다시 정했습니다. 보완한 기획안은 정식 개발 로드맵에 반영됐습니다.' },
  { title: '사업 전략', href: '/portfolio/#strategy', match: /전략|시장|제휴|뱅크몰/, answer: '뱅크몰 전략사업부에서는 제휴 성과를 분석해 삼성카드·현대카드·현대캐피탈로 금융 제휴를 확대했습니다. ThinkingAI에서는 한국 AI·AX 시장 변화를 분석하고 조직 구성과 산업 확장 방향을 경영진에 보고했습니다.' },
  { title: '프로젝트', href: '/ax/', match: /프로젝트|만들|개발|구축|크래프톤|krafton|하림|PoC/i, answer: '크래프톤에서는 PoC 두 건을 설계하고 수행하며 AI 에이전트 도입에 필요한 데이터 범위를 검토했습니다. 하림 프로젝트에서는 소셜 데이터로 소비자의 구매 장벽을 분석하는 에이전트를 만들었습니다.' },
  { title: '발표', href: '/portfolio/#talks', match: /발표|세미나|강연/, answer: 'TikTok × ThinkingAI 세미나에서 데이터를 활용해 앱 성과를 높이는 전략을 주제로 발표했습니다. 발표 목록에는 현장에서 다룬 주제와 관련 자료가 정리돼 있습니다.' },
  { title: '경력', href: '/portfolio/#career', match: /경력|직장|이력|경험/, answer: '정민수님은 뱅크몰에서 데이터 분석가로, AIPIM에서 제조 AI 엔지니어로 일했습니다. ThinkingAI에서는 기업 고객의 AI·데이터 프로젝트를 과제 정의부터 구축과 교육까지 이끌고 있습니다.' },
  { title: '포트폴리오 메인', href: '/portfolio/', match: /소개|누구|누군|지원자|메인|정민수|강점/, answer: '정민수님은 AI/빅데이터 전문 실무자입니다. 고객을 만나 과제를 정의하고, 직접 구축한 뒤 현업 교육까지 맡아왔습니다.' },
]
type Turn = { question: string; topic: typeof topics[number] | undefined }

function TypedMessage({ text, children }: { text: string; children?: React.ReactNode }) {
  const words = text.match(/\S+\s*/g) ?? []
  const [visible, setVisible] = useState(0)
  useEffect(() => {
    const chunks = text.match(/\S+\s*/g) ?? []
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let count = 0
    let timer: number
    function advance() {
      count = motion.matches ? chunks.length : count + 1
      setVisible(count)
      if (count < chunks.length) {
        const word = chunks[count - 1]
        const pause = /[.!?]\s*$/.test(word) ? 170 : 0
        timer = window.setTimeout(advance, 45 + word.trim().length * 12 + pause)
      }
    }
    function motionChanged() {
      if (motion.matches) { window.clearTimeout(timer); setVisible(chunks.length) }
    }
    advance()
    motion.addEventListener('change', motionChanged)
    return () => { window.clearTimeout(timer); motion.removeEventListener('change', motionChanged) }
  }, [text])
  const done = visible >= words.length
  return <>
    <p className="chat-typed" aria-hidden="true">{words.map((word, i) =>
      <span key={i} className={i < visible ? 'chat-word shown' : 'chat-word'}>{word}</span>
    )}</p>    {done && <><span className="chat-sr">{text}</span>{children}</>}
  </>
}
export default function IntroChat() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [menu, setMenu] = useState(false)
  const [session, setSession] = useState(0)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ block: 'end' }) }, [turns])
  function ask() {
    const question = draft.trim()
    if (!question) return
    setTurns([...turns, { question, topic: topics.find(t => t.match.test(question)) }])
    setDraft('')
    input.current?.focus()
  }
  return <main className="chatdesk">
    <aside className={'chatnav' + (menu ? ' show' : '')} id="chat-navigation">
      <strong><Sparkles size={20}/> Portfolio AI</strong>
      <button onClick={() => { setSession(n => n + 1); setTurns([]); setDraft(''); setMenu(false); input.current?.focus() }}><SquarePen size={16}/> 새 대화</button>
      <small>현재 대화</small><div className="chat-active"><MessageSquare size={16}/> 정민수 지원자 소개</div>
      <small>포트폴리오 자료</small>
      {topics.map(t => <a key={t.href} href={t.href}><FolderOpen size={16}/>{t.title}</a>)}
    </aside>
    <section className="chatpane">
      <header><button className="chat-toggle" aria-label="자료 목록" aria-expanded={menu} aria-controls="chat-navigation" onClick={() => setMenu(!menu)}><PanelLeft size={18}/></button><MessageSquare size={17}/><h1>정민수 지원자 소개</h1></header>
      <div className="chatflow"><div className="chatpage" role="log" aria-live="polite">
        <div className="chatby"><Sparkles size={17}/> 포트폴리오 AI</div>
        <div className="chatintro"><TypedMessage key={session} text={'안녕하세요, 담당자님. 정민수 지원자를 소개해 드릴게요.\n\n정민수님은 AI/빅데이터 전문 실무자입니다. 고객과 함께 문제를 정의하고, 직접 구축한 뒤 실제 업무에 쓰일 때까지 교육을 맡아왔습니다.\n\n어떤 경험부터 살펴보시겠어요?'}>        <nav aria-label="포트폴리오 바로가기">{[topics[2], topics[0], topics[1], topics[5]].map(t => <a href={t.href} key={t.href}><FolderOpen size={16}/>{t.title}<ArrowUpRight size={15}/></a>)}</nav><Strengths /></TypedMessage></div>
        {turns.map(({question, topic}, i) => <div key={i} className="chatturn"><p className="chatquestion">{question}</p><div className="chatby"><Sparkles size={17}/> 포트폴리오 AI</div><TypedMessage text={topic?.answer ?? '포트폴리오에서 이 질문에 꼭 맞는 내용을 찾지 못했습니다. 제품 기획, 사업 전략, 프로젝트, 발표 또는 경력 중 어떤 경험이 궁금하신가요?'}>{topic && <a href={topic.href}>{topic.title} 보러가기 ↗</a>}</TypedMessage></div>)}
        <div ref={end}/>
      </div></div>
      <form className="chatcomposer" onSubmit={e => { e.preventDefault(); ask() }}>
        <input ref={input} aria-label="지원자에 대한 질문" placeholder="정민수 지원자에 대해 물어보세요" value={draft} onChange={e => setDraft(e.target.value)}/>
        <button disabled={!draft.trim()} aria-label="질문 보내기"><ArrowUp size={20}/></button>
      </form>
    </section>
  </main>
}
