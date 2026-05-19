'use client'

import Header from '@/components/common/Header'
import Link from 'next/link'

interface Feature {
  icon: string
  title: string
  desc: string
}

interface ComingSoonPageProps {
  module: string
  nameKo: string
  desc: string
  moduleIcon: string
  accentColor: string       // e.g. 'blue'
  features: Feature[]
  roadmap: { phase: string; items: string[] }[]
}

const COLOR_MAP: Record<string, {
  gradient: string
  border: string
  badge: string
  iconBg: string
  text: string
  glow1: string
  glow2: string
  featureBg: string
}> = {
  blue: {
    gradient: 'from-blue-500/20 via-sky-500/10 to-transparent',
    border: 'border-blue-500/30',
    badge: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
    iconBg: 'bg-blue-500/15',
    text: 'text-blue-400',
    glow1: 'bg-blue-500/8',
    glow2: 'bg-sky-500/6',
    featureBg: 'bg-blue-500/10 border-blue-500/20',
  },
  violet: {
    gradient: 'from-violet-500/20 via-purple-500/10 to-transparent',
    border: 'border-violet-500/30',
    badge: 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
    iconBg: 'bg-violet-500/15',
    text: 'text-violet-400',
    glow1: 'bg-violet-500/8',
    glow2: 'bg-purple-500/6',
    featureBg: 'bg-violet-500/10 border-violet-500/20',
  },
  emerald: {
    gradient: 'from-emerald-500/20 via-green-500/10 to-transparent',
    border: 'border-emerald-500/30',
    badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    iconBg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    glow1: 'bg-emerald-500/8',
    glow2: 'bg-green-500/6',
    featureBg: 'bg-emerald-500/10 border-emerald-500/20',
  },
  pink: {
    gradient: 'from-pink-500/20 via-rose-500/10 to-transparent',
    border: 'border-pink-500/30',
    badge: 'bg-pink-500/20 text-pink-300 border border-pink-500/30',
    iconBg: 'bg-pink-500/15',
    text: 'text-pink-400',
    glow1: 'bg-pink-500/8',
    glow2: 'bg-rose-500/6',
    featureBg: 'bg-pink-500/10 border-pink-500/20',
  },
}

export default function ComingSoonPage({
  module,
  nameKo,
  desc,
  moduleIcon,
  accentColor,
  features,
  roadmap,
}: ComingSoonPageProps) {
  const c = COLOR_MAP[accentColor] ?? COLOR_MAP['blue']

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 md:py-10 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className={`absolute top-0 right-0 w-[600px] h-[600px] ${c.glow1} rounded-full blur-[160px]`} />
          <div className={`absolute bottom-0 left-0 w-[500px] h-[500px] ${c.glow2} rounded-full blur-[140px]`} />
        </div>

        <div className="max-w-4xl mx-auto relative z-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-8">
            <Link href="/" className="hover:text-white transition-colors">도구함</Link>
            <span>/</span>
            <span className={`font-bold ${c.text}`}>{module}</span>
          </div>

          {/* Hero Section */}
          <div className={`rounded-2xl border bg-gradient-to-br ${c.gradient} ${c.border} p-6 md:p-10 mb-8`}>
            <div className="flex flex-col md:flex-row md:items-center gap-5">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl shrink-0 ${c.iconBg}`}>
                {moduleIcon}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-black tracking-widest ${c.text}`}>{module}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${c.badge}`}>준비 중</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-black text-[var(--text-primary)] mb-2">{nameKo}</h1>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">{desc}</p>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="mb-8">
            <h2 className="text-sm font-bold text-[var(--text-muted)] uppercase tracking-widest mb-4">핵심 기능</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((f) => (
                <div key={f.title} className={`flex items-start gap-3 p-4 rounded-xl border ${c.featureBg}`}>
                  <span className="text-xl shrink-0">{f.icon}</span>
                  <div>
                    <div className={`text-sm font-bold ${c.text} mb-0.5`}>{f.title}</div>
                    <div className="text-xs text-[var(--text-muted)] leading-relaxed">{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Roadmap */}
          <div className="mb-10">
            <h2 className="text-sm font-bold text-[var(--text-muted)] uppercase tracking-widest mb-4">개발 로드맵</h2>
            <div className="flex flex-col gap-3">
              {roadmap.map((r, i) => (
                <div key={r.phase} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-black shrink-0 ${
                      i === 0 ? `${c.text} border-current` : 'text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}>
                      {i + 1}
                    </div>
                    {i < roadmap.length - 1 && <div className="w-px flex-1 bg-[var(--border-subtle)] mt-1" />}
                  </div>
                  <div className="pb-4">
                    <div className={`text-xs font-bold mb-1 ${i === 0 ? c.text : 'text-[var(--text-muted)]'}`}>{r.phase}</div>
                    <ul className="flex flex-col gap-0.5">
                      {r.items.map(item => (
                        <li key={item} className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                          <span className="text-[8px]">◦</span>{item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Back CTA */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-white transition-colors"
          >
            ← 도구함으로 돌아가기
          </Link>
        </div>
      </main>
    </div>
  )
}
