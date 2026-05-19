import ComingSoonPage from '@/components/common/ComingSoonPage'

export default function BoardPage() {
  return (
    <ComingSoonPage
      module="BOARD"
      nameKo="협업 보드"
      desc="수업 중 학생들의 생각을 실시간으로 수집·공유하는 공간. 패들렛의 단점(피드 흘러내림, 과제 추적 불가)을 해결한 교실 특화 협업 보드입니다."
      moduleIcon="🧩"
      accentColor="violet"
      features={[
        { icon: '🎨', title: '4가지 레이아웃', desc: '담벼락·그리드·스트림·캔버스. 수업 목적에 맞게 선택' },
        { icon: '📝', title: '멀티미디어 포스트', desc: '텍스트·이미지·링크·음성·드로잉 카드 작성' },
        { icon: '🔐', title: '승인 게이트', desc: '학생 게시물 교사 확인 후 공개. 부적절 콘텐츠 AI 자동 감지' },
        { icon: '👍', title: '반응 & 자기점검', desc: '이모지 반응·댓글·✅이해/⚠️혼동/❌모름 실시간 이해도 체크' },
        { icon: '📤', title: '내보내기', desc: 'PDF 다운로드·PNG 스크린샷·공유 링크. 포트폴리오 자동 아카이브' },
        { icon: '🏫', title: '수업 특화 기능', desc: '활동 타이머 연동·발표 모드·모둠별 영역 분리' },
      ]}
      roadmap={[
        { phase: 'P0 — MVP', items: ['담벼락·그리드 레이아웃', '포스트 작성 (텍스트+이미지)', '승인 게이트', 'PDF 내보내기'] },
        { phase: 'P1 — 완성도', items: ['스트림·캔버스 레이아웃', '자기점검 반응', '발표 모드', '활동 타이머'] },
        { phase: 'P2 — 차별화', items: ['마인드맵 레이아웃', 'AI 콘텐츠 안전망', '포트폴리오 아카이브'] },
      ]}
    />
  )
}
