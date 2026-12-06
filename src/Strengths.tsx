const strengths: [string, number, string][] = [
  ['마케팅', 85, '뱅크몰에서 데이터 기반 플랫폼 개편을 맡아 가입 전환을 32.9% 높였습니다. TikTok 세미나에서는 데이터로 앱 성과를 개선하는 전략을 발표했습니다.'],
  ['개발', 94, '월 200억 건 이상 규모의 이벤트 데이터 연동을 이끌고, 구매 장벽 분석 에이전트의 데이터 호출을 65회에서 약 20회로 줄였습니다.'],
  ['사업', 87, '제휴 성과를 분석해 금융사 세 곳으로 제휴를 확대했습니다. ThinkingAI에서는 한국 AX 시장을 분석해 산업 확장 방향을 경영진에 보고했습니다.'],
  ['커뮤니케이션', 93, '고객사 임직원 약 300명을 대상으로 직무별 교육을 설계하고 진행했습니다. 한 고객사에서는 교육 뒤 활성 사용자가 2~3명에서 약 12명으로 늘었습니다.'],
  ['제품', 88, 'AI CRM 기능 20건을 기획했습니다. 에이전트 성과 분석 기획안은 제품 조직의 의견을 반영해 보완한 뒤 정식 개발 로드맵에 올렸습니다.'],
]

function vertex(index: number, radius: number) {
  const angle = (index * 360 / strengths.length - 90) * Math.PI / 180
  return [160 + radius * Math.cos(angle), 122 + radius * Math.sin(angle)]
}

export default function Strengths() {
  return <figure className="strengths">
    <figcaption>프로젝트로 보는 다섯 가지 역량</figcaption><small>각 축은 100% 만점입니다. 포트폴리오에 기록된 담당 범위, 실행 규모와 성과를 바탕으로 AI가 평가했습니다.</small>
    <div className="strengths-body">
      <svg viewBox="0 0 320 244" role="img" aria-label="마케팅, 개발, 사업, 커뮤니케이션, 제품 역량 그래프">
        <polygon points={strengths.map((_, i) => vertex(i, 86).join(',')).join(' ')} fill="#edf4ff" stroke="#91afe4"/>
        <polygon points={strengths.map(([, score], i) => vertex(i, 86 * score / 100).join(',')).join(' ')} fill="#bfd5fa" stroke="#2457c5" strokeWidth="2"/>
        {strengths.map(([name, score], i) => {
          const [x, y] = vertex(i, 86)
          const [sx, sy] = vertex(i, 86 * score / 100)
          const [tx, ty] = vertex(i, 108)
          return <g key={name}><line x1="160" y1="122" x2={x} y2={y} stroke="#c4d5ef"/>
            <circle cx={sx} cy={sy} r="4" fill="#2457c5"/>
            <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle">{name}</text></g>
        })}
        <rect x="128" y="108" width="64" height="28" rx="14" fill="white"/>
        <text x="160" y="123" textAnchor="middle" dominantBaseline="middle">정민수</text>
      </svg>
      <dl>{strengths.map(([name, score, detail]) => <div key={name}><dt>{name} · {score}%</dt><dd>{detail}</dd></div>)}</dl>
    </div>
  </figure>
}
