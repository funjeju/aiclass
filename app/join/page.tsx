'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signInAnonymously, updateProfile } from 'firebase/auth'
import { auth, db } from '@/lib/firebase'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import Link from 'next/link'

export default function JoinPage() {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [name, setName] = useState('')
  const [step, setStep] = useState<'pin' | 'name'>('pin')
  const [pinData, setPinData] = useState<{ classCode: string; teacherUid: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handlePinSubmit = async () => {
    if (pin.length !== 6) { setError('6자리 PIN을 입력하세요.'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/pin/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, displayName: '_check' }),
      })
      if (!res.ok) {
        const d = await res.json()
        setError(d.error || 'PIN 확인에 실패했습니다.')
        return
      }
      const data = await res.json()
      setPinData({ classCode: data.classCode, teacherUid: data.teacherUid })
      setStep('name')
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!name.trim() || !pinData) return
    setLoading(true)
    setError('')
    try {
      // 익명 로그인
      const cred = await signInAnonymously(auth)
      const u = cred.user
      await updateProfile(u, { displayName: name.trim() })

      // Firestore 프로필 생성 (기존 학생 계정과 같은 구조)
      await setDoc(doc(db, 'users', u.uid), {
        uid: u.uid,
        displayName: name.trim(),
        role: 'student',
        classCode: pinData.classCode,
        isPinUser: true,
        profileCompleted: true,
        createdAt: serverTimestamp(),
        pinExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      })

      // 로그인 활동 기록
      fetch('/api/classroom/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: u.uid,
          studentName: name.trim(),
          classCode: pinData.classCode,
          type: 'login',
          value: { device: 'pin', isPinUser: true },
        }),
      }).catch(() => {})

      router.push('/')
    } catch (e: any) {
      console.error(e)
      setError('입장에 실패했습니다. 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* 로고 */}
        <div className="text-center mb-8">
          <p className="text-4xl mb-3">🏫</p>
          <h1 className="text-2xl font-black text-white">수업 참여하기</h1>
          <p className="text-zinc-500 text-sm mt-1">선생님께 받은 PIN 번호로 입장하세요</p>
        </div>

        <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6 space-y-4">
          {step === 'pin' ? (
            <>
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-2">6자리 PIN 번호</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={e => { setPin(e.target.value.replace(/\D/g, '')); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handlePinSubmit()}
                  placeholder="000000"
                  autoFocus
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl px-4 py-4 text-white text-3xl font-mono tracking-[0.5em] text-center focus:outline-none focus:border-orange-500/60 placeholder-zinc-700 transition-colors"
                />
              </div>
              {error && <p className="text-red-400 text-sm text-center">{error}</p>}
              <button
                onClick={handlePinSubmit}
                disabled={loading || pin.length !== 6}
                className="w-full py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? '확인 중...' : 'PIN 확인'}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2.5">
                <span className="text-emerald-400 text-lg">✓</span>
                <div>
                  <p className="text-emerald-300 text-xs font-bold">PIN 확인 완료</p>
                  <p className="text-zinc-400 text-[11px]">클래스 코드: {pinData?.classCode}</p>
                </div>
                <button onClick={() => { setStep('pin'); setPin(''); setPinData(null) }} className="ml-auto text-zinc-600 hover:text-zinc-400 text-xs">변경</button>
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-2">내 이름 (선생님과 친구들에게 표시됩니다)</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => { setName(e.target.value); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleJoin()}
                  placeholder="이름을 입력하세요"
                  maxLength={20}
                  autoFocus
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl px-4 py-3.5 text-white text-lg font-semibold focus:outline-none focus:border-orange-500/60 placeholder-zinc-600 transition-colors"
                />
              </div>
              {error && <p className="text-red-400 text-sm text-center">{error}</p>}
              <button
                onClick={handleJoin}
                disabled={loading || !name.trim()}
                className="w-full py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? '입장 중...' : '수업 참여하기 🚀'}
              </button>
            </>
          )}
        </div>

        <div className="text-center mt-6">
          <p className="text-zinc-600 text-xs">
            구글 계정이 있나요?{' '}
            <Link href="/?login=1" className="text-orange-400 hover:text-orange-300 transition-colors">로그인</Link>
          </p>
          <p className="text-zinc-700 text-[10px] mt-2">
            PIN 세션은 24시간 후 만료됩니다
          </p>
        </div>
      </div>
    </div>
  )
}
