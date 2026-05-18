'use client'

interface Props {
  text: string
  lang?: string
  size?: 'sm' | 'md'
  className?: string
}

export default function SpeakerButton({ text, lang = 'en-US', size = 'sm', className = '' }: Props) {
  const speak = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = 0.85
    window.speechSynthesis.speak(u)
  }

  const sz = size === 'md' ? 'w-7 h-7' : 'w-5 h-5'
  const iconSz = size === 'md' ? 14 : 11

  return (
    <button
      onClick={speak}
      title={`"${text}" 발음 듣기`}
      className={`inline-flex items-center justify-center rounded-full bg-[var(--bg-elevated)] hover:bg-blue-500/20 text-[var(--text-subtle)] hover:text-blue-400 transition-colors shrink-0 ${sz} ${className}`}
    >
      <svg width={iconSz} height={iconSz} viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
      </svg>
    </button>
  )
}
