import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!)

const CATEGORY_LABEL: Record<string, string> = {
  recipe: '요리', english: '영어', learning: '학습', news: '뉴스',
  selfdev: '자기계발', travel: '여행', story: '스토리', tips: '팁',
  voice: '녹음메모', report: '보고서',
}

interface SummaryMeta {
  id: string
  sessionId: string
  title: string
  channel?: string
  category: string
  tags: string[]
  shortText?: string
  savedDate?: string
}

interface ChatMessage { role: 'user' | 'model'; content: string }

export async function POST(req: NextRequest) {
  try {
    const { messages, source, summaryMeta }: {
      messages: ChatMessage[]
      source: 'mypage' | 'square'
      summaryMeta: SummaryMeta[]
    } = await req.json()

    if (!messages?.length) {
      return NextResponse.json({ error: '메시지가 필요합니다.' }, { status: 400 })
    }

    const query = messages[messages.length - 1].content
    const candidates = summaryMeta ?? []
    const contextLabel = source === 'mypage' ? '내 라이브러리' : '스퀘어'

    if (candidates.length === 0) {
      return NextResponse.json({
        text: '저장된 영상이 없어요. 영상을 먼저 요약하고 저장해보세요!',
        relatedIds: [],
      })
    }

    // 클라이언트가 1차 필터링한 후보 목록을 Gemini가 최종 시맨틱 랭킹
    const contextList = candidates.map((s, i) => {
      const cat = CATEGORY_LABEL[s.category] ?? s.category
      return [
        `[${i + 1}] ID:${s.id}`,
        `제목: ${s.title}`,
        `카테고리: ${cat}`,
        s.channel ? `채널: ${s.channel}` : '',
        s.tags.length > 0 ? `태그: ${s.tags.slice(0, 5).join(', ')}` : '',
        s.shortText ? `내용: ${s.shortText}` : '',
        s.savedDate ? `저장일: ${s.savedDate}` : '',
      ].filter(Boolean).join(' | ')
    }).join('\n')

    const systemInstruction = `당신은 ${contextLabel} AI 검색 도우미입니다.
아래 영상 후보 목록에서 사용자의 검색 의도에 가장 잘 맞는 영상을 찾아 ID 순서로 반환하세요.

[영상 후보 - ${candidates.length}개]
${contextList}

규칙:
- 제목, 카테고리, 채널, 태그, 내용을 종합해 관련도 높은 순으로 정렬하세요.
- "최근", "얼마 전" 표현은 저장일 기준 최신 항목 우선.
- 관련 없는 영상은 포함하지 마세요.
- 하나도 없으면 솔직하게 없다고 하세요.
- 응답 형식 (반드시 이 순서, 두 줄):
  줄1: 1~2문장 자연어 설명 (예: "파스타 관련 영상 2개를 찾았어요.")
  줄2: [RELATED:id1,id2,...] — 관련도 높은 순 최대 8개, 없으면 [RELATED:]`

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction,
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 512,
        // @ts-expect-error thinkingConfig not yet in types
        thinkingConfig: { thinkingBudget: 0 },
      },
    })

    const history = messages.slice(0, -1).map(m => ({
      role: m.role as 'user' | 'model',
      parts: [{ text: m.content }],
    }))

    const chat = model.startChat({ history })
    const result = await chat.sendMessage(query)
    const rawText = result.response.text()

    let relatedIds: string[] = []
    // ']' 없이 잘린 경우도 매칭 (maxOutputTokens 초과 시 닫는 괄호 누락)
    const relatedMatch = rawText.match(/\[RELATED:([^\]]*)\]?/)
    if (relatedMatch && relatedMatch[1].trim()) {
      relatedIds = relatedMatch[1].split(',').map(id => id.trim()).filter(Boolean).slice(0, 8)
    }
    const text = rawText.replace(/\[RELATED:[^\]]*\]?/g, '').trim()

    return NextResponse.json({ text, relatedIds })
  } catch (e) {
    const errMsg = e instanceof Error ? e.message : String(e)
    console.error('[Chat API] error:', errMsg)
    return NextResponse.json({ error: '오류가 발생했습니다.', detail: errMsg }, { status: 500 })
  }
}
