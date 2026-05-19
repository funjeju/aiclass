'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/common/Header'
import { useAuth } from '@/providers/AuthProvider'
import { createEngageQuiz } from '@/lib/engage'
import type { EngageQuestion, QuestionType } from '@/types/engage'

function makeId() {
  return Math.random().toString(36).slice(2, 10)
}

function makeQuestion(type: QuestionType): EngageQuestion {
  return {
    id: makeId(),
    type,
    question: '',
    options: type === 'multiple' ? [
      { id: 'A', text: '' },
      { id: 'B', text: '' },
      { id: 'C', text: '' },
      { id: 'D', text: '' },
    ] : undefined,
    correctAnswer: type === 'ox' ? 'O' : '',
    timeLimit: 30,
    points: 100,
  }
}

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple: '선택형',
  ox: 'OX',
  short: '단답형',
}

export default function QuizCreatePage() {
  const { user, userProfile } = useAuth()
  const router = useRouter()

  const [title, setTitle] = useState('')
  const [questions, setQuestions] = useState<EngageQuestion[]>([makeQuestion('multiple')])
  const [saving, setSaving] = useState(false)

  const classCode = userProfile?.classCode

  const addQuestion = useCallback((type: QuestionType) => {
    setQuestions(prev => [...prev, makeQuestion(type)])
  }, [])

  const updateQuestion = useCallback((idx: number, updates: Partial<EngageQuestion>) => {
    setQuestions(prev => prev.map((q, i) => i === idx ? { ...q, ...updates } : q))
  }, [])

  const removeQuestion = useCallback((idx: number) => {
    setQuestions(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const updateOption = useCallback((qIdx: number, optId: string, text: string) => {
    setQuestions(prev => prev.map((q, i) => {
      if (i !== qIdx || !q.options) return q
      return { ...q, options: q.options.map(o => o.id === optId ? { ...o, text } : o) }
    }))
  }, [])

  const handleSave = async (status: 'draft' | 'ready') => {
    if (!title.trim()) { alert('퀴즈 제목을 입력해주세요'); return }
    if (questions.some(q => !q.question.trim())) { alert('모든 문제를 입력해주세요'); return }
    if (!classCode) { alert('클래스 정보가 없습니다'); return }

    setSaving(true)
    try {
      const token = await user!.getIdToken()
      const quizId = await createEngageQuiz({
        classCode,
        teacherId: user!.uid,
        title: title.trim(),
        questions,
        settings: {
          mode: 'live',
          showRanking: true,
          showExplanation: true,
          shuffleQuestions: false,
          shuffleOptions: false,
          allowRetry: false,
        },
        status,
      })
      router.push(`/engage/quiz/${quizId}`)
    } catch (err: any) {
      alert('저장 실패: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] font-sans">
      <Header />
      <main className="px-4 py-6 max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mb-6">
          <Link href="/" className="hover:text-white transition-colors">도구함</Link>
          <span>/</span>
          <Link href="/engage" className="hover:text-white transition-colors">ENGAGE</Link>
          <span>/</span>
          <span className="text-pink-400 font-bold">퀴즈 만들기</span>
        </div>

        {/* 제목 */}
        <div className="mb-6">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="퀴즈 제목을 입력하세요"
            className="w-full text-xl font-bold bg-transparent border-b border-[var(--border-default)] pb-2 outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-500 transition-colors"
          />
        </div>

        {/* 문제 목록 */}
        <div className="flex flex-col gap-4 mb-6">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
              {/* 문제 헤더 */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-pink-400">Q{idx + 1}</span>
                  <div className="flex gap-1">
                    {(['multiple', 'ox', 'short'] as QuestionType[]).map(t => (
                      <button
                        key={t}
                        onClick={() => updateQuestion(idx, {
                          type: t,
                          correctAnswer: t === 'ox' ? 'O' : '',
                          options: t === 'multiple' ? [
                            { id: 'A', text: '' }, { id: 'B', text: '' },
                            { id: 'C', text: '' }, { id: 'D', text: '' },
                          ] : undefined,
                        })}
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${
                          q.type === t
                            ? 'bg-pink-500 text-white'
                            : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white'
                        }`}
                      >
                        {TYPE_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[var(--text-muted)]">⏱</span>
                    <input
                      type="number"
                      value={q.timeLimit || ''}
                      onChange={e => updateQuestion(idx, { timeLimit: Number(e.target.value) || undefined })}
                      placeholder="∞"
                      className="w-12 text-xs text-center bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] rounded px-1 py-0.5 outline-none text-[var(--text-muted)]"
                    />
                    <span className="text-[10px] text-[var(--text-muted)]">초</span>
                  </div>
                  {questions.length > 1 && (
                    <button
                      onClick={() => removeQuestion(idx)}
                      className="text-[var(--text-muted)] hover:text-red-400 text-xs transition-colors"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* 문제 텍스트 */}
              <textarea
                value={q.question}
                onChange={e => updateQuestion(idx, { question: e.target.value })}
                placeholder="문제를 입력하세요"
                rows={2}
                className="w-full text-sm bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-500 transition-colors resize-none mb-3"
              />

              {/* 선택형 보기 */}
              {q.type === 'multiple' && q.options && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {q.options.map(opt => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuestion(idx, { correctAnswer: opt.id })}
                        className={`w-6 h-6 rounded-full border-2 text-xs font-black shrink-0 transition-colors ${
                          q.correctAnswer === opt.id
                            ? 'border-pink-500 bg-pink-500 text-white'
                            : 'border-[var(--border-default)] text-[var(--text-muted)] hover:border-pink-500'
                        }`}
                      >
                        {opt.id}
                      </button>
                      <input
                        type="text"
                        value={opt.text}
                        onChange={e => updateOption(idx, opt.id, e.target.value)}
                        placeholder={`보기 ${opt.id}`}
                        className="flex-1 text-xs bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-500 transition-colors"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* OX */}
              {q.type === 'ox' && (
                <div className="flex gap-3 mb-3">
                  {(['O', 'X'] as const).map(v => (
                    <button
                      key={v}
                      onClick={() => updateQuestion(idx, { correctAnswer: v })}
                      className={`flex-1 py-2.5 rounded-xl text-lg font-black transition-colors ${
                        q.correctAnswer === v
                          ? v === 'O' ? 'bg-blue-500 text-white' : 'bg-red-500 text-white'
                          : 'bg-[var(--bg-elevated-2)] text-[var(--text-muted)] hover:text-white border border-[var(--border-subtle)]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}

              {/* 단답형 정답 */}
              {q.type === 'short' && (
                <div className="mb-3">
                  <input
                    type="text"
                    value={q.correctAnswer}
                    onChange={e => updateQuestion(idx, { correctAnswer: e.target.value })}
                    placeholder="정답 키워드 (포함 여부로 채점)"
                    className="w-full text-sm bg-[var(--bg-elevated-2)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pink-500 transition-colors"
                  />
                </div>
              )}

              {/* 해설 */}
              <input
                type="text"
                value={q.explanation || ''}
                onChange={e => updateQuestion(idx, { explanation: e.target.value })}
                placeholder="해설 (선택, 정답 공개 후 표시)"
                className="w-full text-xs bg-transparent border-b border-[var(--border-subtle)] pb-1 outline-none text-[var(--text-muted)] placeholder:text-[var(--text-muted)]/50 focus:border-pink-500 transition-colors"
              />
            </div>
          ))}
        </div>

        {/* 문제 추가 버튼 */}
        <div className="flex gap-2 mb-8">
          {(['multiple', 'ox', 'short'] as QuestionType[]).map(t => (
            <button
              key={t}
              onClick={() => addQuestion(t)}
              className="flex-1 py-2 rounded-xl border border-dashed border-[var(--border-default)] text-xs text-[var(--text-muted)] hover:border-pink-500 hover:text-pink-400 transition-colors"
            >
              + {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        {/* 저장 버튼 */}
        <div className="flex gap-3">
          <button
            onClick={() => handleSave('draft')}
            disabled={saving}
            className="flex-1 py-3 rounded-xl border border-[var(--border-default)] text-sm text-[var(--text-muted)] hover:text-white hover:border-[var(--border-default)] transition-colors font-bold disabled:opacity-50"
          >
            초안 저장
          </button>
          <button
            onClick={() => handleSave('ready')}
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-sm font-bold transition-colors disabled:opacity-50"
          >
            {saving ? '저장 중...' : '완료 · 수업 준비'}
          </button>
        </div>
      </main>
    </div>
  )
}
