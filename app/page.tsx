import Header from '@/components/common/Header'
import Link from 'next/link'

const MODULES = [
  {
    id: 'classtube',
    name: 'CLASSTUBE',
    nameKo: 'AI 영상 수업',
    desc: 'YouTube 영상을 AI로 요약하고\n퀴즈·찬반토론까지 한 번에',
    icon: '🎬',
    href: '/classtube',
    gradient: 'from-orange-500/25 via-amber-500/15 to-transparent',
    border: 'border-orange-500/40 hover:border-orange-400/70',
    badge: '사용 가능',
    badgeCls: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
    iconBg: 'bg-orange-500/15',
    accentText: 'text-orange-400',
    ctaCls: 'bg-orange-500 hover:bg-orange-400 text-white',
    features: ['AI 자동 요약 (10가지 카테고리)', '영상 퀴즈 자동 생성', 'ClassWall 실시간 수업'],
  },
  {
    id: 'track',
    name: 'TRACK',
    nameKo: '과제 관리',
    desc: '과제 배포·수거·피드백을\n한 화면에서. 미제출 알림 자동',
    icon: '📋',
    href: '/track',
    gradient: 'from-blue-500/20 via-sky-500/10 to-transparent',
    border: 'border-blue-500/30 hover:border-blue-400/60',
    badge: '준비 중',
    badgeCls: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
    iconBg: 'bg-blue-500/15',
    accentText: 'text-blue-400',
    ctaCls: 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30',
    features: ['컬러코드 제출 현황 대시보드', '미제출 학생 즉시 알림', '스탬프 피드백 시스템'],
  },
  {
    id: 'board',
    name: 'BOARD',
    nameKo: '협업 보드',
    desc: '학생 생각을 실시간으로\n수집·공유하는 협업 공간',
    icon: '🧩',
    href: '/board',
    gradient: 'from-violet-500/20 via-purple-500/10 to-transparent',
    border: 'border-violet-500/30 hover:border-violet-400/60',
    badge: '준비 중',
    badgeCls: 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
    iconBg: 'bg-violet-500/15',
    accentText: 'text-violet-400',
    ctaCls: 'bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/30',
    features: ['담벼락·그리드·캔버스 레이아웃', '승인 게이트 + AI 안전망', 'PDF·이미지 내보내기'],
  },
  {
    id: 'learn',
    name: 'LEARN',
    nameKo: '암기 학습',
    desc: '플래시카드·스펠링·테스트\n3단계 + 망각곡선 복습',
    icon: '🃏',
    href: '/learn',
    gradient: 'from-emerald-500/20 via-green-500/10 to-transparent',
    border: 'border-emerald-500/30 hover:border-emerald-400/60',
    badge: '준비 중',
    badgeCls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    iconBg: 'bg-emerald-500/15',
    accentText: 'text-emerald-400',
    ctaCls: 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30',
    features: ['3단계 암기 시스템', 'Spaced Repetition 알고리즘', '매치 게임 + 학급 랭킹'],
  },
  {
    id: 'engage',
    name: 'ENGAGE',
    nameKo: '퀴즈·게임',
    desc: '실시간 퀴즈·토론·워크시트\n전원 참여, 결과 즉시 확인',
    icon: '🎮',
    href: '/engage',
    gradient: 'from-pink-500/20 via-rose-500/10 to-transparent',
    border: 'border-pink-500/30 hover:border-pink-400/60',
    badge: '준비 중',
    badgeCls: 'bg-pink-500/20 text-pink-300 border border-pink-500/30',
    iconBg: 'bg-pink-500/15',
    accentText: 'text-pink-400',
    ctaCls: 'bg-pink-500/20 hover:bg-pink-500/30 text-pink-300 border border-pink-500/30',
    features: ['실시간 퀴즈 + 스피드 게임', '찬반·신호등·PMI 토론 6종', '발표자 뽑기·모둠 편성·타이머'],
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 md:py-10 relative overflow-hidden">
        {/* Background glows */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-orange-500/8 rounded-full blur-[160px]" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-violet-500/8 rounded-full blur-[140px]" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          {/* Hero */}
          <div className="text-center mb-10 md:mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              AI 교실 도구함
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-[var(--text-primary)] tracking-tight mb-3">
              선생님을 위한<br className="md:hidden" /> <span className="text-orange-400">5가지</span> 수업 도구
            </h1>
            <p className="text-sm md:text-base text-[var(--text-muted)] max-w-xl mx-auto">
              YouTube 요약부터 과제 관리, 협업 보드, 암기 학습, 실시간 퀴즈까지<br className="hidden md:block" />
              수업에 필요한 모든 것이 한 곳에
            </p>
          </div>

          {/* Module Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {MODULES.map((mod, i) => (
              <Link
                key={mod.id}
                href={mod.href}
                className={`group relative flex flex-col rounded-2xl border bg-gradient-to-br ${mod.gradient} ${mod.border} p-5 md:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-black/20 ${
                  i === 0 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                {/* Badge */}
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl ${mod.iconBg}`}>
                    {mod.icon}
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide ${mod.badgeCls}`}>
                    {mod.badge}
                  </span>
                </div>

                {/* Title */}
                <div className="mb-1">
                  <span className={`text-xs font-black tracking-widest ${mod.accentText}`}>{mod.name}</span>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] leading-tight">{mod.nameKo}</h2>
                </div>

                {/* Desc */}
                <p className="text-xs text-[var(--text-muted)] mb-4 leading-relaxed whitespace-pre-line">{mod.desc}</p>

                {/* Features */}
                <ul className="flex flex-col gap-1.5 mb-5 flex-1">
                  {mod.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
                      <span className={`mt-0.5 shrink-0 text-[10px] ${mod.accentText}`}>✦</span>
                      {f}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <div className={`w-full text-center text-xs font-bold py-2.5 rounded-xl transition-all ${mod.ctaCls}`}>
                  {mod.badge === '사용 가능' ? '바로 시작하기 →' : '미리보기 →'}
                </div>
              </Link>
            ))}
          </div>

          {/* Bottom note */}
          <p className="text-center text-xs text-[var(--text-muted)] mt-8 opacity-60">
            TRACK · BOARD · LEARN · ENGAGE는 순차적으로 오픈 예정입니다
          </p>
        </div>
      </main>
    </div>
  )
}
