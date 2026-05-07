'use client'

import { useState, useRef, useEffect } from 'react'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { getSavedSummariesByFolder, saveMultiReport } from '@/lib/db'
import { getLocalUserId } from '@/lib/user'
import { downloadPdf } from '@/lib/downloadPdf'
import type { SavedSummary } from '@/lib/db'

type PurposeType = 'auto' | 'contrast' | 'series' | 'research' | 'tutorial'

const PURPOSE_OPTIONS: { key: PurposeType; label: string; icon: string; desc: string }[] = [
  { key: 'auto',     label: 'AI 자동',    icon: '🤖', desc: 'AI가 영상 관계를 자동 분류' },
  { key: 'contrast', label: '비교/대조',  icon: '⚖️', desc: '서로 다른 관점 비교' },
  { key: 'series',   label: '시리즈',     icon: '📺', desc: '순서가 있는 연속 영상' },
  { key: 'research', label: '참고자료',   icon: '🔬', desc: '다각도 리서치 종합' },
  { key: 'tutorial', label: '튜토리얼',   icon: '📚', desc: '단계별 학습 가이드' },
]

const CONFIDENCE_LABEL: Record<string, string> = { high: '높음', medium: '보통', low: '낮음' }
const TYPE_LABEL: Record<string, string> = {
  contrast: '비교/대조', series: '시리즈', research: '리서치', tutorial: '튜토리얼', diverse: '종합 분석',
}

// ── Report section renderers ──────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-base font-black text-[var(--bg-base)] mb-3">{title}</h2>
      {children}
    </div>
  )
}

function ExecSummary({ text }: { text: string }) {
  return (
    <div>
      <h2 className="text-base font-black text-[var(--bg-base)] mb-2">📌 핵심 요약</h2>
      <p className="text-zinc-700 text-sm leading-relaxed bg-orange-50 rounded-xl p-4 border-l-4 border-orange-500">{text}</p>
    </div>
  )
}

function ConfidenceBadge({ value }: { value: string }) {
  const color = value === 'high' ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
    : value === 'medium' ? 'text-orange-600 bg-orange-50 border-orange-200'
    : 'text-zinc-400 bg-zinc-100 border-zinc-200'
  return <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${color}`}>{(CONFIDENCE_LABEL[value] ?? value).toUpperCase()}</span>
}

function renderSeries(report: any) {
  return (
    <>
      {report.executive_summary && <ExecSummary text={report.executive_summary} />}

      {report.episode_summaries?.length > 0 && (
        <Section title="📋 에피소드 요약">
          <div className="space-y-3">
            {report.episode_summaries.map((ep: any, i: number) => (
              <div key={i} className="flex gap-3 items-start p-3 rounded-xl border border-zinc-100 bg-zinc-50">
                <span className="w-7 h-7 rounded-full bg-orange-500 text-white text-xs font-black flex items-center justify-center shrink-0">{ep.video ?? i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-zinc-800">{ep.role}</p>
                  <p className="text-zinc-600 text-xs mt-0.5 leading-relaxed">{ep.core_content}</p>
                  {ep.key_takeaway && (
                    <p className="text-orange-600 text-xs mt-1 font-medium">→ {ep.key_takeaway}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.narrative_arc && (
        <Section title="🎬 내러티브 흐름">
          <div className="space-y-2">
            {[
              { key: 'opening', label: '도입', color: 'border-blue-400' },
              { key: 'development', label: '전개', color: 'border-orange-400' },
              { key: 'resolution', label: '결론', color: 'border-emerald-400' },
            ].map(({ key, label, color }) => report.narrative_arc[key] && (
              <div key={key} className={`flex gap-3 items-start pl-3 border-l-4 ${color}`}>
                <div>
                  <p className="text-xs font-bold text-zinc-500 uppercase mb-0.5">{label}</p>
                  <p className="text-zinc-700 text-sm leading-relaxed">{report.narrative_arc[key]}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.cumulative_insights?.length > 0 && (
        <Section title="💡 시리즈 통합 인사이트">
          <div className="space-y-2">
            {report.cumulative_insights.map((ci: any, i: number) => (
              <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <span className="shrink-0 text-orange-500 font-bold text-sm mt-0.5">✦</span>
                <div className="flex-1 min-w-0">
                  <p className="text-zinc-700 text-sm leading-relaxed">{ci.insight}</p>
                  {ci.builds_on?.length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {ci.builds_on.map((n: number) => (
                        <span key={n} className="text-[10px] px-1.5 py-0.5 rounded bg-orange-50 text-orange-600 font-medium">영상{n}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.recommended_order?.length > 0 && (
        <Section title="🔢 추천 시청 순서">
          <div className="flex flex-wrap gap-2">
            {report.recommended_order.map((n: number, i: number) => (
              <div key={i} className="flex items-center gap-1">
                <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">{n}</span>
                {i < report.recommended_order.length - 1 && <span className="text-zinc-400 text-xs">→</span>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.conclusion && (
        <div className="border-t-2 border-zinc-100 pt-5">
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">📝 결론</h2>
          <p className="text-zinc-700 text-sm leading-relaxed">{report.conclusion}</p>
        </div>
      )}
    </>
  )
}

function renderContrast(report: any) {
  return (
    <>
      {report.executive_summary && <ExecSummary text={report.executive_summary} />}

      {report.positions?.length > 0 && (
        <Section title="🎯 각 영상의 입장">
          <div className="space-y-3">
            {report.positions.map((p: any, i: number) => (
              <div key={i} className="p-3 rounded-xl border border-zinc-100 bg-zinc-50">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs font-bold flex items-center justify-center">영{p.video ?? i + 1}</span>
                  <p className="font-bold text-sm text-zinc-800">{p.stance}</p>
                </div>
                {p.key_argument && <p className="text-zinc-600 text-xs leading-relaxed ml-8">{p.key_argument}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.debate_matrix?.length > 0 && (
        <Section title="📊 논점별 비교">
          <div className="space-y-3">
            {report.debate_matrix.map((row: any, i: number) => (
              <div key={i} className="rounded-xl border border-zinc-100 overflow-hidden">
                <div className="bg-zinc-100 px-3 py-1.5">
                  <p className="font-bold text-xs text-zinc-700">{row.topic}</p>
                </div>
                <div className="divide-y divide-zinc-100">
                  {row.views?.map((v: any, j: number) => (
                    <div key={j} className="flex gap-2 px-3 py-2 items-start">
                      <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 font-bold mt-0.5">영상{v.video}</span>
                      <p className="text-zinc-700 text-xs leading-relaxed">{v.position}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {(report.common_ground?.length > 0 || report.key_differences?.length > 0) && (
        <Section title="⚖️ 공통점 vs 차이점">
          <div className="grid grid-cols-2 gap-4">
            {report.common_ground?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-emerald-700 mb-2 uppercase">공통점</p>
                <ul className="space-y-1.5">
                  {report.common_ground.map((c: string, i: number) => (
                    <li key={i} className="text-xs text-zinc-700 flex items-start gap-1.5">
                      <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>{c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {report.key_differences?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-orange-700 mb-2 uppercase">핵심 차이점</p>
                <ul className="space-y-1.5">
                  {report.key_differences.map((d: string, i: number) => (
                    <li key={i} className="text-xs text-zinc-700 flex items-start gap-1.5">
                      <span className="text-orange-500 mt-0.5 shrink-0">↔</span>{d}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Section>
      )}

      {report.evidence_assessment?.length > 0 && (
        <Section title="🔍 근거 평가">
          <div className="space-y-2">
            {report.evidence_assessment.map((ea: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 font-bold mt-0.5">영상{ea.video}</span>
                <ConfidenceBadge value={ea.strength} />
                <p className="text-zinc-700 text-xs flex-1 leading-relaxed">{ea.reason}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.synthesis && (
        <div>
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">🔄 종합 시각</h2>
          <p className="text-zinc-700 text-sm leading-relaxed bg-blue-50 rounded-xl p-4 border-l-4 border-blue-400">{report.synthesis}</p>
        </div>
      )}

      {report.verdict && (
        <div className="border-t-2 border-zinc-100 pt-5">
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">⚡ 실용적 결론</h2>
          <p className="text-zinc-700 text-sm leading-relaxed">{report.verdict}</p>
        </div>
      )}
    </>
  )
}

function renderResearch(report: any) {
  return (
    <>
      {report.executive_summary && <ExecSummary text={report.executive_summary} />}

      {report.research_question && (
        <div>
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">❓ 핵심 리서치 질문</h2>
          <p className="text-zinc-800 text-sm font-semibold leading-relaxed bg-purple-50 rounded-xl p-4 border-l-4 border-purple-400">{report.research_question}</p>
        </div>
      )}

      {report.findings?.length > 0 && (
        <Section title="🔬 주요 발견사항">
          <div className="space-y-2">
            {report.findings.map((f: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <ConfidenceBadge value={f.confidence} />
                <div className="flex-1 min-w-0">
                  <p className="text-zinc-700 text-sm leading-relaxed">{f.finding}</p>
                  {f.supported_by?.length > 0 && (
                    <div className="flex gap-1 mt-1.5">
                      {f.supported_by.map((n: number) => (
                        <span key={n} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-600 font-medium">영상{n}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.unique_contributions?.length > 0 && (
        <Section title="✨ 영상별 독자적 기여">
          <div className="space-y-2">
            {report.unique_contributions.map((uc: any, i: number) => (
              <div key={i} className="flex gap-3 items-start p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-600 font-bold mt-0.5">영상{uc.video}</span>
                <p className="text-zinc-700 text-sm leading-relaxed">{uc.unique_point}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.contradictions?.length > 0 && (
        <Section title="⚡ 상충되는 관점">
          <div className="space-y-3">
            {report.contradictions.map((c: any, i: number) => (
              <div key={i} className="rounded-xl border border-red-100 overflow-hidden">
                <div className="bg-red-50 px-3 py-1.5">
                  <p className="font-bold text-xs text-red-700">{c.topic}</p>
                </div>
                <div className="grid grid-cols-2 divide-x divide-red-100">
                  <div className="p-3">
                    <p className="text-[10px] text-zinc-500 font-bold mb-1">영상{c.video_a}</p>
                    <p className="text-zinc-700 text-xs leading-relaxed">{c.view_a}</p>
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] text-zinc-500 font-bold mb-1">영상{c.video_b}</p>
                    <p className="text-zinc-700 text-xs leading-relaxed">{c.view_b}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.knowledge_synthesis && (
        <div>
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">🧠 종합 이해</h2>
          <p className="text-zinc-700 text-sm leading-relaxed bg-purple-50 rounded-xl p-4 border-l-4 border-purple-400">{report.knowledge_synthesis}</p>
        </div>
      )}

      {report.further_questions?.length > 0 && (
        <Section title="🔮 추가 탐구 질문">
          <ul className="space-y-1.5">
            {report.further_questions.map((q: string, i: number) => (
              <li key={i} className="text-zinc-600 text-sm flex items-start gap-2">
                <span className="text-purple-400 mt-0.5 shrink-0">?</span>{q}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.conclusion && (
        <div className="border-t-2 border-zinc-100 pt-5">
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">📝 결론</h2>
          <p className="text-zinc-700 text-sm leading-relaxed">{report.conclusion}</p>
        </div>
      )}
    </>
  )
}

function renderTutorial(report: any) {
  const DIFF_COLOR: Record<string, string> = {
    beginner: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    intermediate: 'text-orange-600 bg-orange-50 border-orange-200',
    advanced: 'text-red-600 bg-red-50 border-red-200',
  }
  return (
    <>
      {report.executive_summary && <ExecSummary text={report.executive_summary} />}

      {report.prerequisites?.length > 0 && (
        <Section title="📋 사전 준비사항">
          <ul className="space-y-1.5">
            {report.prerequisites.map((p: string, i: number) => (
              <li key={i} className="text-zinc-700 text-sm flex items-start gap-2">
                <span className="text-blue-400 mt-0.5 shrink-0">•</span>{p}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.learning_path?.length > 0 && (
        <Section title="🗺️ 학습 경로">
          <div className="space-y-3">
            {report.learning_path.map((step: any, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="shrink-0 flex flex-col items-center">
                  <span className="w-7 h-7 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center">{step.step ?? i + 1}</span>
                  {i < report.learning_path.length - 1 && <div className="w-0.5 h-4 bg-emerald-200 mt-1" />}
                </div>
                <div className="flex-1 min-w-0 pb-3">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-zinc-800">{step.skill}</p>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 font-medium">영상{step.video}</span>
                  </div>
                  <p className="text-zinc-600 text-xs mt-0.5 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.key_concepts?.length > 0 && (
        <Section title="💡 핵심 개념">
          <div className="space-y-2">
            {report.key_concepts.map((kc: any, i: number) => (
              <div key={i} className="p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-bold text-sm text-zinc-800">{kc.concept}</p>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-600 font-medium">영상{kc.introduced_in}</span>
                </div>
                <p className="text-zinc-600 text-xs leading-relaxed">{kc.description}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.practice_items?.length > 0 && (
        <Section title="🛠️ 실습 과제">
          <div className="space-y-2">
            {report.practice_items.map((pi: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <span className={`shrink-0 text-[9px] px-1.5 py-0.5 rounded font-bold border mt-0.5 ${DIFF_COLOR[pi.difficulty] ?? DIFF_COLOR.beginner}`}>
                  {pi.difficulty?.toUpperCase()}
                </span>
                <p className="text-zinc-700 text-sm leading-relaxed flex-1">{pi.task}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.mastery_checklist?.length > 0 && (
        <Section title="✅ 완료 체크리스트">
          <ul className="space-y-2">
            {report.mastery_checklist.map((item: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-zinc-700 text-sm">
                <span className="text-emerald-500 mt-0.5 shrink-0">☐</span>{item}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.conclusion && (
        <div className="border-t-2 border-zinc-100 pt-5">
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">📝 결론</h2>
          <p className="text-zinc-700 text-sm leading-relaxed">{report.conclusion}</p>
        </div>
      )}
    </>
  )
}

function renderDiverse(report: any) {
  return (
    <>
      {report.executive_summary && <ExecSummary text={report.executive_summary} />}

      {report.key_themes?.length > 0 && (
        <Section title="🔍 주요 테마">
          <div className="space-y-3">
            {report.key_themes.map((t: any, i: number) => (
              <div key={i} className="flex gap-3 items-start">
                <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                <div>
                  <p className="font-bold text-sm text-zinc-800">{t.theme}</p>
                  <p className="text-zinc-600 text-xs mt-0.5 leading-relaxed">{t.description}</p>
                  <div className="flex gap-1 mt-1">
                    {t.videos?.map((n: number) => (
                      <span key={n} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 font-medium">영상{n}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.insights?.length > 0 && (
        <Section title="💡 핵심 인사이트">
          <div className="space-y-2">
            {report.insights.map((ins: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl border border-zinc-100 bg-zinc-50">
                <ConfidenceBadge value={ins.importance} />
                <p className="text-zinc-700 text-sm flex-1 leading-relaxed">{ins.insight}</p>
                <span className="shrink-0 text-[10px] text-zinc-400 font-medium mt-0.5">영상{ins.source_video}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.unexpected_connections?.length > 0 && (
        <Section title="🔗 의외의 연결점">
          <ul className="space-y-2">
            {report.unexpected_connections.map((c: string, i: number) => (
              <li key={i} className="text-zinc-700 text-sm flex items-start gap-2">
                <span className="text-pink-400 mt-0.5 shrink-0">↔</span>{c}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {report.comparison && (
        <Section title="⚖️ 비교 분석">
          <div className="grid grid-cols-2 gap-4">
            {report.comparison.common?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-emerald-700 mb-2 uppercase">공통점</p>
                <ul className="space-y-1.5">
                  {report.comparison.common.map((c: string, i: number) => (
                    <li key={i} className="text-xs text-zinc-700 flex items-start gap-1.5">
                      <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>{c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {report.comparison.differences?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-orange-700 mb-2 uppercase">차이점</p>
                <ul className="space-y-1.5">
                  {report.comparison.differences.map((d: string, i: number) => (
                    <li key={i} className="text-xs text-zinc-700 flex items-start gap-1.5">
                      <span className="text-orange-500 mt-0.5 shrink-0">↔</span>{d}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Section>
      )}

      {report.action_items?.length > 0 && (
        <Section title="🚀 실행 방안">
          <div className="space-y-2">
            {report.action_items.map((a: any, i: number) => (
              <div key={i} className="flex items-start gap-3">
                <span className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black mt-0.5 ${
                  a.priority === 'high' ? 'bg-red-500 text-white' :
                  a.priority === 'medium' ? 'bg-orange-400 text-white' : 'bg-zinc-300 text-zinc-700'
                }`}>{i + 1}</span>
                <p className="text-zinc-700 text-sm leading-relaxed">{a.action}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {report.conclusion && (
        <div className="border-t-2 border-zinc-100 pt-5">
          <h2 className="text-base font-black text-[var(--bg-base)] mb-2">📝 결론</h2>
          <p className="text-zinc-700 text-sm leading-relaxed">{report.conclusion}</p>
        </div>
      )}
    </>
  )
}

function renderReportBody(type: string, report: any) {
  switch (type) {
    case 'series':   return renderSeries(report)
    case 'contrast': return renderContrast(report)
    case 'research': return renderResearch(report)
    case 'tutorial': return renderTutorial(report)
    default:         return renderDiverse(report)
  }
}

// ── Main page ─────────────────────────────────────────────────────

export default function ReportPage() {
  const { user } = useAuth()
  const [mySummaries, setMySummaries] = useState<SavedSummary[]>([])
  const [loadingLibrary, setLoadingLibrary] = useState(false)
  const [selectedVideos, setSelectedVideos] = useState<SavedSummary[]>([])
  const [reportTitle, setReportTitle] = useState('')
  const [purposeType, setPurposeType] = useState<PurposeType>('auto')
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<{ relationship: any; report: any } | null>(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [search, setSearch] = useState('')
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const uid = user?.uid ?? getLocalUserId()
    if (!uid || uid.startsWith('user_')) return
    setLoadingLibrary(true)
    getSavedSummariesByFolder(uid, 'all')
      .then(setMySummaries)
      .catch(() => {})
      .finally(() => setLoadingLibrary(false))
  }, [user])

  const toggleVideo = (s: SavedSummary) => {
    setSelectedVideos(prev => {
      const exists = prev.find(v => v.id === s.id)
      if (exists) return prev.filter(v => v.id !== s.id)
      if (prev.length >= 5) return prev
      return [...prev, s]
    })
  }

  const handleGenerate = async () => {
    if (selectedVideos.length < 1) return
    setGenerating(true)
    setError('')
    setResult(null)
    setSaved(false)
    try {
      const videos = selectedVideos.map(v => ({
        title: v.title,
        channel: v.channel,
        summary: v.summary,
        transcript: (v as any).transcript?.slice(0, 2000),
      }))
      const res = await fetch('/api/multi-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos, reportTitle, purposeType }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setResult(await res.json())
    } catch (e: any) {
      setError(e.message || '보고서 생성 실패')
    } finally {
      setGenerating(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return
    setDownloading(true)
    try {
      await downloadPdf(reportRef.current, `report_${Date.now()}.pdf`)
    } finally {
      setDownloading(false)
    }
  }

  const handleSave = async () => {
    if (!result || !user) return
    setSaving(true)
    try {
      const uid = getLocalUserId()
      await saveMultiReport({
        userId: uid,
        title: reportTitle || '멀티 인사이트 보고서',
        reportType: result.relationship.type,
        purposeType,
        videos: selectedVideos.map(v => ({ title: v.title, channel: v.channel ?? '', thumbnail: v.thumbnail })),
        report: result.report,
        relationship: result.relationship,
        isPublic: false,
      })
      setSaved(true)
    } catch (e) {
      alert('저장에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  const filtered = search.trim()
    ? mySummaries.filter(s =>
        s.title.toLowerCase().includes(search.toLowerCase()) ||
        (s.channel ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : mySummaries

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Header title="멀티 영상 인사이트 보고서" />

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">

        {/* 헤더 */}
        <div>
          <h1 className="text-white font-bold text-xl mb-1">📊 멀티 영상 인사이트 보고서</h1>
          <p className="text-zinc-500 text-sm">영상 1~5개를 선택하면 AI가 종합 인사이트를 보고서로 작성합니다.</p>
        </div>

        {/* 보고서 설정 */}
        <div className="bg-[var(--bg-surface-2)] border border-[var(--border-default)] rounded-2xl p-5 space-y-4">
          <p className="text-white font-semibold text-sm">보고서 정보</p>
          <input
            value={reportTitle}
            onChange={e => setReportTitle(e.target.value)}
            placeholder="보고서 제목 (선택)"
            className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-orange-500/40"
          />

          {/* 목적 선택 */}
          <div>
            <p className="text-zinc-400 text-xs mb-2">분석 목적</p>
            <div className="grid grid-cols-5 gap-1.5">
              {PURPOSE_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setPurposeType(opt.key)}
                  title={opt.desc}
                  className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    purposeType === opt.key
                      ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                      : 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-zinc-500 hover:text-white hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="text-base leading-none">{opt.icon}</span>
                  <span className="text-[10px] leading-tight text-center">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 영상 선택 */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-white font-semibold text-sm">영상 선택 <span className="text-zinc-500 font-normal">({selectedVideos.length}/5)</span></p>
            {selectedVideos.length > 0 && (
              <button onClick={() => setSelectedVideos([])} className="text-xs text-zinc-500 hover:text-white transition-colors">전체 해제</button>
            )}
          </div>

          {selectedVideos.length > 0 && (
            <div className="flex flex-col gap-2">
              {selectedVideos.map((v, i) => (
                <div key={v.id} className="flex items-center gap-3 bg-orange-500/10 border border-orange-500/20 rounded-xl px-3 py-2">
                  <span className="text-orange-400 font-bold text-xs w-5 shrink-0">{i + 1}</span>
                  <img src={v.thumbnail} alt="" className="w-10 h-7 rounded-lg object-cover shrink-0" />
                  <p className="text-white text-xs font-medium flex-1 min-w-0 truncate">{v.title}</p>
                  <button onClick={() => toggleVideo(v)} className="shrink-0 text-zinc-500 hover:text-red-400 text-xs transition-colors">✕</button>
                </div>
              ))}
            </div>
          )}

          {user && (
            <div className="space-y-2">
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="내 라이브러리에서 검색..."
                className="w-full bg-[var(--bg-surface-2)] border border-[var(--border-default)] rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--border-strong)]"
              />
              {loadingLibrary ? (
                <div className="flex justify-center py-6">
                  <div className="w-6 h-6 rounded-full border-2 border-orange-500/30 border-t-orange-500 animate-spin" />
                </div>
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {filtered.slice(0, 30).map(s => {
                    const isSelected = selectedVideos.some(v => v.id === s.id)
                    const isDisabled = !isSelected && selectedVideos.length >= 5
                    return (
                      <button
                        key={s.id}
                        onClick={() => !isDisabled && toggleVideo(s)}
                        disabled={isDisabled}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-orange-500/15 border-orange-500/30'
                            : isDisabled
                              ? 'bg-[var(--bg-surface-2)] border-[var(--border-subtle)] opacity-40 cursor-not-allowed'
                              : 'bg-[var(--bg-surface-2)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border text-[9px] font-bold ${
                          isSelected ? 'bg-orange-500 border-orange-500 text-white' : 'border-[var(--border-strong)] text-transparent'
                        }`}>
                          {isSelected ? selectedVideos.findIndex(v => v.id === s.id) + 1 : ''}
                        </div>
                        <img src={s.thumbnail} alt="" className="w-12 h-8 rounded-lg object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-xs font-medium truncate">{s.title}</p>
                          <p className="text-zinc-500 text-[10px]">{s.channel}</p>
                        </div>
                      </button>
                    )
                  })}
                  {filtered.length === 0 && (
                    <p className="text-zinc-600 text-sm text-center py-6">저장된 영상이 없습니다.</p>
                  )}
                </div>
              )}
            </div>
          )}
          {!user && (
            <p className="text-zinc-600 text-sm text-center py-4 bg-[var(--bg-surface-2)] rounded-xl">로그인하면 내 라이브러리에서 바로 선택할 수 있어요.</p>
          )}
        </div>

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        <button
          onClick={handleGenerate}
          disabled={selectedVideos.length < 1 || generating}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-pink-500 hover:opacity-90 disabled:opacity-40 text-white font-bold text-sm transition-all flex items-center justify-center gap-2"
        >
          {generating ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              보고서 생성 중...
            </>
          ) : `📊 보고서 생성하기 (${selectedVideos.length}개 영상)`}
        </button>

        {/* 보고서 결과 */}
        {result && (
          <div className="space-y-4">
            {/* 액션 버튼 */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <p className="text-white font-bold text-sm">📄 생성된 보고서</p>
                <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/20 font-medium">
                  {TYPE_LABEL[result.relationship.type] ?? result.relationship.type}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {user && (
                  <button
                    onClick={handleSave}
                    disabled={saving || saved}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all border ${
                      saved
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 cursor-default'
                        : 'bg-[var(--overlay-subtle)] hover:bg-[var(--overlay-default)] text-white border-[var(--border-default)] disabled:opacity-50'
                    }`}
                  >
                    {saved ? '✓ 저장됨' : saving ? '저장 중...' : '💾 저장'}
                  </button>
                )}
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--overlay-subtle)] hover:bg-[var(--overlay-default)] text-white text-sm font-bold transition-all border border-[var(--border-default)] disabled:opacity-50"
                >
                  {downloading ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  )}
                  PDF
                </button>
              </div>
            </div>

            {/* 관계 분석 뱃지 */}
            {result.relationship.analysis && (
              <div className="bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-xs text-zinc-400 leading-relaxed">
                <span className="font-bold text-zinc-300">AI 분석: </span>{result.relationship.analysis}
              </div>
            )}

            {/* 보고서 본문 (PDF 캡처 대상) */}
            <div ref={reportRef} className="bg-white text-[var(--bg-base)] rounded-2xl p-8 space-y-7 font-sans">
              {/* 헤더 */}
              <div className="border-b-2 border-orange-500 pb-5">
                <div className="text-orange-500 text-xs font-bold uppercase tracking-widest mb-1">SSOKTUBE AI Report</div>
                <h1 className="text-2xl font-black text-zinc-900">
                  {reportTitle || '종합 인사이트 보고서'}
                </h1>
                <p className="text-zinc-500 text-sm mt-1">
                  {TYPE_LABEL[result.relationship.type] ?? '종합 분석'} · 영상 {selectedVideos.length}개 · {new Date().toLocaleDateString('ko-KR')}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {selectedVideos.map((v, i) => (
                    <span key={v.id} className="text-[11px] px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-medium">
                      {i + 1}. {v.title.slice(0, 30)}{v.title.length > 30 ? '...' : ''}
                    </span>
                  ))}
                </div>
              </div>

              {renderReportBody(result.relationship.type, result.report)}

              <div className="text-center text-[10px] text-zinc-300 pt-4 border-t border-zinc-100">
                Generated by SSOKTUBE AI · {new Date().toLocaleString('ko-KR')}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
