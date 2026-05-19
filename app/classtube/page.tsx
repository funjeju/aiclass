import UrlInput from '@/components/home/UrlInput'
import Header from '@/components/common/Header'
import Link from 'next/link'

export default function ClasstubePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="flex flex-col items-center justify-center px-4 py-3 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[700px] h-[700px] bg-orange-500/10 rounded-full blur-[150px]" />
          <div className="absolute bottom-0 left-10 w-[600px] h-[600px] bg-amber-600/10 rounded-full blur-[120px]" />
        </div>

        <div className="flex flex-col items-center gap-6 w-full max-w-3xl relative z-10">
          {/* Breadcrumb */}
          <div className="self-start flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Link href="/" className="hover:text-white transition-colors">도구함</Link>
            <span>/</span>
            <span className="text-orange-400 font-bold">CLASSTUBE</span>
          </div>

          {/* Title */}
          <div className="text-center flex flex-col gap-3">
            <div className="hidden md:flex flex-row items-center gap-5">
              <img
                src="/logo.png"
                alt="쏙튜브 SSOKTUBE"
                className="h-16 w-auto shrink-0 logo-hero"
              />
              <div className="flex flex-col gap-1 text-left">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black tracking-widest text-orange-400 bg-orange-500/15 px-2 py-0.5 rounded-full border border-orange-500/30">
                    CLASSTUBE
                  </span>
                </div>
                <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-wide">
                  유튜브를 <span className="text-orange-400">SSOK</span>쏙, 내 지식을 <span className="text-emerald-400">SSUK</span>쑥
                </h1>
                <p className="text-sm font-medium text-[var(--text-muted)] tracking-wide">
                  쏙튜브 — 가장 스마트한 유튜브 AI 요약 저장소
                </p>
              </div>
            </div>
            <div className="md:hidden flex flex-col items-center gap-1">
              <span className="text-[10px] font-black tracking-widest text-orange-400 bg-orange-500/15 px-2 py-0.5 rounded-full border border-orange-500/30">
                CLASSTUBE
              </span>
              <h1 className="text-base font-bold text-[var(--text-primary)] tracking-wide">
                유튜브를 <span className="text-orange-400">SSOK</span>쏙, 내 지식을 <span className="text-emerald-400">SSUK</span>쑥
              </h1>
              <p className="text-xs font-medium text-[var(--text-muted)] tracking-wide">
                쏙튜브 — 가장 스마트한 유튜브 AI 요약 저장소
              </p>
            </div>
          </div>

          <UrlInput />
        </div>
      </main>
    </div>
  )
}
