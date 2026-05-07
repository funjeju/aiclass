import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

export const maxDuration = 90

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!)
const model = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
  systemInstruction:
    'You are a JSON generator. Always respond with valid JSON only. No explanation, no markdown, no code blocks. Start with { and end with }.',
  generationConfig: {
    temperature: 0.5,
    maxOutputTokens: 16384,
    // @ts-expect-error thinkingConfig not yet in types
    thinkingConfig: { thinkingBudget: 0 },
  },
})

type RelationType = 'series' | 'contrast' | 'research' | 'tutorial' | 'diverse'

function buildVideoList(videos: any[], summaryLimit = 600, transcriptLimit = 500) {
  return videos
    .map(
      (v: any, i: number) => `
[영상 ${i + 1}] ${v.title} — ${v.channel}
요약: ${JSON.stringify(v.summary).slice(0, summaryLimit)}
${v.transcript ? `자막(일부): ${v.transcript.slice(0, transcriptLimit)}` : ''}
`.trim(),
    )
    .join('\n\n')
}

function buildReportPrompt(
  type: RelationType,
  videos: any[],
  meta: { title: string; purpose: string; relationship: any },
) {
  const videoList = buildVideoList(videos)
  const base = `당신은 전문 리서치 어시스턴트입니다.
보고서 제목: ${meta.title || '종합 인사이트 보고서'}
작성 목적: ${meta.purpose || '영상들의 핵심 인사이트를 종합 정리'}
영상 관계 분석: ${meta.relationship.analysis}
영상 역할: ${(meta.relationship.video_roles ?? []).map((r: string, i: number) => `영상${i + 1}=${r}`).join(', ')}

영상 목록:
${videoList}
`

  if (type === 'series') {
    return `${base}
이 영상들은 시리즈물입니다. 다음 JSON 형식으로 시리즈 보고서를 작성하세요:
{
  "executive_summary": "시리즈 전체 3-4문장 요약",
  "episode_summaries": [
    { "video": 1, "role": "에피소드 역할 또는 제목", "core_content": "핵심 내용 1-2문장", "key_takeaway": "가장 중요한 1가지" }
  ],
  "narrative_arc": {
    "opening": "시리즈 시작의 문제 또는 맥락",
    "development": "중간 전개 및 발전 과정",
    "resolution": "시리즈가 도달한 결론 또는 미해결 과제"
  },
  "cumulative_insights": [
    { "insight": "시리즈를 통해 쌓인 인사이트", "builds_on": [1, 2] }
  ],
  "recommended_order": [1, 2],
  "conclusion": "시리즈 전체 결론 2-3문장"
}`
  }

  if (type === 'contrast') {
    return `${base}
이 영상들은 같은 주제에 대해 서로 다른 관점을 제시합니다. 다음 JSON 형식으로 대조 분석 보고서를 작성하세요:
{
  "executive_summary": "대조 분석 핵심 요약 3-4문장",
  "positions": [
    { "video": 1, "stance": "핵심 주장/입장 한 문장", "key_argument": "주요 근거" }
  ],
  "debate_matrix": [
    { "topic": "논점", "views": [{ "video": 1, "position": "입장" }] }
  ],
  "common_ground": ["두 영상이 동의하는 점"],
  "key_differences": ["핵심 차이점"],
  "evidence_assessment": [
    { "video": 1, "strength": "high|medium|low", "reason": "근거 평가 한 문장" }
  ],
  "synthesis": "양측 관점을 종합한 균형잡힌 시각 2-3문장",
  "verdict": "어떤 상황에서 어느 관점이 더 유효한지 실용적 결론"
}`
  }

  if (type === 'research') {
    return `${base}
이 영상들은 같은 주제를 다양한 각도에서 조사·분석합니다. 다음 JSON 형식으로 리서치 보고서를 작성하세요:
{
  "executive_summary": "리서치 핵심 요약 3-4문장",
  "research_question": "이 영상들이 공통으로 다루는 핵심 질문",
  "findings": [
    { "finding": "공통 발견사항", "supported_by": [1, 2], "confidence": "high|medium|low" }
  ],
  "unique_contributions": [
    { "video": 1, "unique_point": "이 영상만의 독자적 관점 또는 정보" }
  ],
  "contradictions": [
    { "topic": "상충되는 주제", "video_a": 1, "view_a": "입장A", "video_b": 2, "view_b": "입장B" }
  ],
  "knowledge_synthesis": "여러 영상의 정보를 종합한 완성된 이해 3-4문장",
  "further_questions": ["아직 답변되지 않은 추가 질문들"],
  "conclusion": "리서치 결론 2-3문장"
}`
  }

  if (type === 'tutorial') {
    return `${base}
이 영상들은 단계별 학습 또는 튜토리얼 시리즈입니다. 다음 JSON 형식으로 학습 가이드 보고서를 작성하세요:
{
  "executive_summary": "학습 목표 및 전체 과정 요약 3-4문장",
  "learning_path": [
    { "step": 1, "video": 1, "skill": "배우는 기술/개념", "description": "단계 설명 1-2문장" }
  ],
  "prerequisites": ["이 시리즈를 시작하기 전에 알아야 할 것들"],
  "key_concepts": [
    { "concept": "핵심 개념", "introduced_in": 1, "description": "개념 설명" }
  ],
  "practice_items": [
    { "task": "실습 과제", "difficulty": "beginner|intermediate|advanced", "related_video": 1 }
  ],
  "mastery_checklist": ["완료 시 할 수 있어야 하는 것들"],
  "conclusion": "학습 완료 후 기대 효과 및 다음 단계 추천 2-3문장"
}`
  }

  // diverse
  return `${base}
이 영상들은 서로 다른 주제를 다루고 있습니다. 각 영상의 가치를 최대화하는 종합 보고서를 작성하세요:
{
  "executive_summary": "전체를 관통하는 핵심 결론 3-4문장",
  "key_themes": [
    { "theme": "주제명", "description": "설명 1-2문장", "videos": [1, 2] }
  ],
  "insights": [
    { "insight": "인사이트 내용", "source_video": 1, "importance": "high|medium|low" }
  ],
  "unexpected_connections": ["다양한 영상들 사이에서 발견된 의외의 연결점"],
  "comparison": {
    "common": ["공통점1", "공통점2"],
    "differences": ["차이점1", "차이점2"]
  },
  "action_items": [
    { "action": "실행 방안", "priority": "high|medium|low" }
  ],
  "conclusion": "결론 2-3문장"
}`
}

function parseJson(text: string) {
  const match = text.trim().match(/\{[\s\S]*\}/)
  if (!match) return null
  return JSON.parse(match[0])
}

export async function POST(req: NextRequest) {
  try {
    const { videos, reportTitle, reportPurpose, purposeType } = await req.json()

    if (!videos || videos.length === 0) {
      return NextResponse.json({ error: '영상 데이터가 없습니다.' }, { status: 400 })
    }

    const videoList = buildVideoList(videos, 700, 600)

    // ── Step 1: 관계 분석 (purposeType이 있으면 생략) ───────────────
    let relationship: any
    if (purposeType && purposeType !== 'auto') {
      const PURPOSE_ANALYSIS: Record<string, string> = {
        contrast: '사용자가 비교·대조 분석을 선택했습니다. 영상들의 관점 차이와 공통점을 중심으로 분석합니다.',
        series: '사용자가 시리즈 분석을 선택했습니다. 영상들의 순서와 내러티브 흐름을 중심으로 분석합니다.',
        research: '사용자가 리서치·참고자료 분석을 선택했습니다. 여러 각도의 정보를 종합하여 완성된 이해를 도출합니다.',
        tutorial: '사용자가 튜토리얼 분석을 선택했습니다. 단계별 학습 경로와 핵심 개념을 중심으로 분석합니다.',
      }
      relationship = {
        type: purposeType as RelationType,
        confidence: 'high',
        analysis: PURPOSE_ANALYSIS[purposeType] || '사용자 지정 분석 유형입니다.',
        video_roles: videos.map((_: any, i: number) => `영상 ${i + 1}`),
      }
    } else {
      const classifyPrompt = `다음 ${videos.length}개의 YouTube 영상들의 상관관계를 분석하고 보고서 유형을 결정하세요.

영상 목록:
${videoList}

관계 유형 정의:
- "series": 같은 채널의 연속물, 순서가 있는 시리즈 (1편·2편 등), 혹은 스토리가 이어지는 내용
- "contrast": 같은 주제에 대해 서로 다른 관점·입장·방법을 가진 영상들 (찬반, 비교, 대안 등)
- "research": 같은 주제를 여러 각도에서 조사·분석하는 영상들 (서로 보완적, 종합하면 완성)
- "tutorial": 기술·기능·지식을 단계별로 배우는 튜토리얼/강의 영상들 (입문→심화 순서)
- "diverse": 주제가 서로 다르거나 관련성이 낮은 영상들

JSON:
{
  "type": "series|contrast|research|tutorial|diverse",
  "confidence": "high|medium|low",
  "analysis": "영상들의 관계를 설명하는 2-3문장. 왜 이 유형으로 분류했는지 포함.",
  "video_roles": ["영상1의 역할 또는 포지션 (10자 이내)", "영상2의 역할"]
}`

      const classifyRes = await model.generateContent(classifyPrompt)
      relationship = parseJson(classifyRes.response.text())
      if (!relationship) {
        return NextResponse.json({ error: '관계 분석 파싱 실패' }, { status: 500 })
      }
    }

    const reportType: RelationType = (relationship.type as RelationType) || 'diverse'

    // ── Step 2: 유형별 보고서 생성 ───────────────────────────────────
    const reportPrompt = buildReportPrompt(reportType, videos, {
      title: reportTitle,
      purpose: reportPurpose,
      relationship,
    })

    const reportRes = await model.generateContent(reportPrompt)
    const report = parseJson(reportRes.response.text())
    if (!report) {
      return NextResponse.json({ error: 'AI 보고서 파싱 실패' }, { status: 500 })
    }

    return NextResponse.json({ relationship, report })
  } catch (e: any) {
    console.error('[multi-report]', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
