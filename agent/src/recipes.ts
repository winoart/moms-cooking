export interface RecipeStep {
  stepNumber: number;
  title: string;
  spokenGuide: string;
  visualCue?: string;
  timerSeconds?: number;
  timerLabel?: string;
  parallelTip?: string;
}

export interface RecipeSosTip {
  issueKey: string;
  issueLabel: string;
  recoveryGuide: string;
}

export interface RecipeIngredientInfo {
  name: string;
  amountSpoken: string;
  substituteTip?: string;
  optional?: boolean;
  scalingNote?: string;
}

export interface RecipeKnowledge {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  category: string;
  servings: number;
  totalMinutes: number;
  ingredients: RecipeIngredientInfo[];
  steps: RecipeStep[];
  sosTips: RecipeSosTip[];
}

export const RECIPES_DB: Record<string, RecipeKnowledge> = {
  'free-fridge': {
    id: 'free-fridge',
    title: '냉장고 털이 자유 요리',
    subtitle: '냉장고에 있는 재료만 말해줘, 엄마가 즉석에서 레시피 짜줄게!',
    emoji: '🧊',
    category: '전체',
    servings: 1,
    totalMinutes: 15,
    ingredients: [],
    steps: [
      {
        stepNumber: 1,
        title: '냉장고 재료 알려주기',
        spokenGuide: '냉장고에 지금 뭐뭐 있는지 편하게 말해줘! 있는 재료로 제일 맛있는 메뉴 바로 골라줄게.',
      },
      {
        stepNumber: 2,
        title: '재료 손질 및 준비',
        spokenGuide: '정한 메뉴에 맞춰 재료부터 하나씩 손질해 보자.',
      },
      {
        stepNumber: 3,
        title: '엄마와 함께 조리하기',
        spokenGuide: '불 조절이랑 간 맞추는 건 내가 옆에서 딱딱 봐줄게!',
      },
    ],
    sosTips: [
      {
        issueKey: 'too_salty',
        issueLabel: '간이 너무 짜졌어요',
        recoveryGuide: '당황하지 마~ 물이나 채소를 조금 더 넣고 한 소끔 끓여보자!',
      },
    ],
  },
  'kimchi-jjigae': {
    id: 'kimchi-jjigae',
    title: '돼지고기 김치찌개',
    subtitle: '실패 없는 깊고 칼칼한 엄마표 집밥 김치찌개',
    emoji: '🍲',
    category: '국/찌개',
    servings: 2,
    totalMinutes: 25,
    ingredients: [
      { name: '신김치', amountSpoken: '종이컵 두 컵 (한 줌 반)', substituteTip: '덜 익었으면 마지막에 식초 반 숟가락만 넣으면 깊은 맛이 살아나.' },
      { name: '돼지고기', amountSpoken: '어른 주먹 하나 크기', substituteTip: '고기 없으면 참치캔이나 스팸으로 대체해도 맛있어!' },
      { name: '두부', amountSpoken: '반 모', substituteTip: '없으면 생략해도 충분히 맛있어.' },
      { name: '대파', amountSpoken: '반 대', substituteTip: '대파 없으면 양파 조금 썰어 넣으면 달큰해.' },
      { name: '참기름', amountSpoken: '밥숟가락 한 큰술', substituteTip: '식용유 한 숟가락으로 볶아도 괜찮아.' },
      { name: '다진 마늘 · 고춧가루', amountSpoken: '각 반 큰술 / 한 큰술', substituteTip: '고춧가루만 살짝 넣어도 칼칼해져.' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: '김치와 고기 한입 크기로 썰기',
        spokenGuide: '먼저 신김치랑 돼지고기를 한입 크기로 썰어두자. 가위로 냄비 위에서 바로 잘라도 편해! 다 썰면 말해줘.',
        visualCue: '숟가락에 쏙 올라가는 크기',
      },
      {
        stepNumber: 2,
        title: '냄비에 참기름 두르고 고기·김치 볶기',
        spokenGuide: '냄비에 참기름 한 숟가락 두르고 중불 켜자. 고기랑 김치 넣고 3분 정도 볶을 건데, 재료 넣고 준비되면 타이머 시작해 달라고 말해줘!',
        visualCue: '김치가 반투명해지고 고소한 냄새가 올라올 때',
        timerSeconds: 180,
        timerLabel: '김치·고기 볶기',
      },
      {
        stepNumber: 3,
        title: '물 붓고 센 불에서 끓이기',
        spokenGuide: '잘 볶아졌지? 이제 물 종이컵 세 컵 붓고 센 불로 올려줘. 김치 국물 서너 숟가락도 같이 넣으면 깊어져.',
        visualCue: '국물이 보글보글 크게 끓어오를 때',
      },
      {
        stepNumber: 4,
        title: '양념 넣고 중불로 10분 푹 끓이기',
        spokenGuide: '끓어오르면 다진 마늘 반 숟가락, 고춧가루 한 숟가락 넣고 중불로 줄여서 10분 푹 끓이자. 양념 넣고 타이머 필요하면 말해줘!',
        timerSeconds: 600,
        timerLabel: '중불로 푹 끓이기',
        parallelTip: '끓는 동안 두부는 도톰하게 썰고, 대파도 송송 썰어두면 딱 맞아.',
      },
      {
        stepNumber: 5,
        title: '두부·대파 올리고 간 맞추기',
        spokenGuide: '이제 썰어둔 두부랑 대파 올리고 2분만 더 끓이자. 국물 한 숟가락 맛보고 짜거나 싱거우면 바로 말해줘!',
        visualCue: '두부가 따뜻해지고 대파 숨이 죽을 때',
        timerSeconds: 120,
        timerLabel: '마무리 끓이기',
      },
    ],
    sosTips: [
      {
        issueKey: 'too_salty',
        issueLabel: '국물이 너무 짜졌어요',
        recoveryGuide: '당황하지 마~ 물 반 컵 먼저 붓고, 두부나 양파 남았으면 조금 더 넣어줘. 한 소끔 끓이면 짠맛이 싹 잡혀!',
      },
      {
        issueKey: 'too_sour',
        issueLabel: '김치가 너무 셔서 시큼해요',
        recoveryGuide: '설탕을 커피 스푼으로 반 스푼만 살짝 넣어봐. 신맛이 둥글어지면서 감칠맛이 살아나.',
      },
      {
        issueKey: 'too_bland',
        issueLabel: '맛이 밍밍하고 싱거워요',
        recoveryGuide: '국간장이나 참치액 한 숟가락 넣고, 김치 국물 있으면 두 숟가락 더 부어서 3분만 더 졸여보자.',
      },
      {
        issueKey: 'burned',
        issueLabel: '냄비 바닥이 눌어붙었어요',
        recoveryGuide: '바닥 긁지 말고 위쪽 건더기랑 국물만 새 냄비로 조심스럽게 옮겨줘! 탄 냄새 안 섞이게 하는 게 제일 중요해.',
      },
    ],
  },
  'jeyuk-bokkeum': {
    id: 'jeyuk-bokkeum',
    title: '매콤 돼지 제육볶음',
    subtitle: '물 안 생기고 불향 살아나는 밥도둑 제육볶음',
    emoji: '🥩',
    category: '볶음/조림',
    servings: 2,
    totalMinutes: 20,
    ingredients: [
      { name: '돼지고기 앞다리살', amountSpoken: '300g (한 근 반)', substituteTip: '대패삼겹살 써도 돼! 기름만 키친타월로 살짝 닦아내자.' },
      { name: '양파', amountSpoken: '반 개', substituteTip: '양배추나 대파로 대신해도 맛있어.' },
      { name: '고추장 · 진간장 · 설탕', amountSpoken: '1큰술 / 2큰술 / 1.5큰술', substituteTip: '설탕 대신 올리고당이나 꿀 쓰면 윤기가 살아나.' },
      { name: '맛술 (미림)', amountSpoken: '밥숟가락 한 큰술', substituteTip: '맛술 없으면 소주 한 숟가락만 넣어도 잡내가 싹 날아가.' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: '양념장 먼저 섞어두기',
        spokenGuide: '그릇에 고추장 한 숟가락, 진간장 두 숟가락, 설탕 한 숟가락 반, 고춧가루 한 숟가락 넣고 잘 섞어두자.',
        visualCue: '설탕이 녹아 걸쭉해질 때',
      },
      {
        stepNumber: 2,
        title: '고기 먼저 센 불에 볶기',
        spokenGuide: '팬에 기름 살짝 두르고 센 불에서 고기만 2분 정도 볶아 수분을 날려줘. 고기 올리고 타이머 필요하면 말해줘!',
        visualCue: '고기 붉은 기가 거의 사라질 때',
        timerSeconds: 120,
        timerLabel: '고기 초벌 볶기',
      },
      {
        stepNumber: 3,
        title: '양념장과 양파 넣고 볶기',
        spokenGuide: '불을 중불로 줄이고 양념장이랑 양파 넣어서 3분 정도 골고루 볶아보자. 준비되면 타이머 말해줘!',
        visualCue: '양파가 투명해지고 윤기가 돌 때',
        timerSeconds: 180,
        timerLabel: '양념 배게 볶기',
      },
      {
        stepNumber: 4,
        title: '참기름 한 바퀴 두르고 마무리',
        spokenGuide: '불 끄고 참기름 반 숟가락 둘러서 한 번 뒤적이면 완성이야! 고생했어~',
      },
    ],
    sosTips: [
      {
        issueKey: 'too_watery',
        issueLabel: '팬에 물이 너무 많아요',
        recoveryGuide: '걱정 마! 센 불로 올리고 수분 날리면서 1분만 빠르게 볶아줘.',
      },
      {
        issueKey: 'burned',
        issueLabel: '양념이 타기 시작했어요',
        recoveryGuide: '얼른 약불로 줄이고 물 두 숟가락만 팬 가장자리에 둘러줘!',
      },
    ],
  },
  'gyeran-mari': {
    id: 'gyeran-mari',
    title: '촉촉한 엄마표 달걀말이',
    subtitle: '찢어지지 않고 도톰하게 마는 약불 비법',
    emoji: '🍳',
    category: '계란/전',
    servings: 2,
    totalMinutes: 10,
    ingredients: [
      { name: '달걀', amountSpoken: '네 알', substituteTip: '세 알로 작게 말아도 괜찮아.' },
      { name: '소금', amountSpoken: '세 손가락 한 꼬집', substituteTip: '소금 대신 참치액 반 숟가락 넣으면 감칠맛이 끝내줘.' },
      { name: '물 또는 우유', amountSpoken: '밥숟가락 두 큰술', substituteTip: '물 조금만 넣으면 훨씬 촉촉하게 말려.' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: '달걀 곱게 풀고 간하기',
        spokenGuide: '달걀 네 알에 소금 한 꼬집, 물 두 숟가락 넣고 알끈 안 보이게 잘 풀어줘. 다 풀면 말해줘!',
      },
      {
        stepNumber: 2,
        title: '약불 예열 후 기름 얇게 닦기',
        spokenGuide: '팬에 기름 살짝 두르고 키친타월로 얇게 닦아내줘. 불은 꼭 제일 약한 불 유지!',
      },
      {
        stepNumber: 3,
        title: '계란물 1/3 붓고 돌돌 말기',
        spokenGuide: '계란물 3분의 1만 붓고 윗면이 반쯤 촉촉하게 익으면 끝에서부터 천천히 말아주자.',
      },
      {
        stepNumber: 4,
        title: '나머지 나눠 붓고 마저 말기',
        spokenGuide: '빈 공간에 남은 계란물 나눠 부으면서 이어서 끝까지 말아주면 완성이야!',
      },
      {
        stepNumber: 5,
        title: '한 김 식히고 도톰하게 썰기',
        spokenGuide: '바로 썰면 부서지니까 도마에서 2분만 식히자. 타이머 필요하면 말해줘!',
        timerSeconds: 120,
        timerLabel: '달걀말이 식히기',
      },
    ],
    sosTips: [
      {
        issueKey: 'torn',
        issueLabel: '말다가 옆구리가 찢어졌어요',
        recoveryGuide: '괜찮아! 남은 계란물을 찢어진 부분에 풀처럼 조금 부어 약불로 덮어 말면 감쪽같이 붙어!',
      },
    ],
  },
  'chadol-doenjang': {
    id: 'chadol-doenjang',
    title: '차돌 된장찌개',
    subtitle: '고소한 차돌박이 기름에 푹 끓인 깊은 집밥 된장찌개',
    emoji: '🍲',
    category: '국/찌개',
    servings: 2,
    totalMinutes: 20,
    ingredients: [
      { name: '차돌박이', amountSpoken: '한 줌 반 (150g)', substituteTip: '우삼겹이나 대패삼겹살로 대신해도 고소해!' },
      { name: '된장', amountSpoken: '밥숟가락으로 두 큰술', substituteTip: '쌈장 반 숟가락 섞으면 고깃집 맛이 확 살아나.' },
      { name: '애호박 · 두부 · 양파', amountSpoken: '각 1/3개 · 반 모 · 반 개', substituteTip: '감자나 버섯 남았으면 같이 넣어도 좋아.' },
      { name: '다진 마늘 · 고춧가루', amountSpoken: '각 반 큰술', substituteTip: '청양고추 하나 썰어 넣으면 칼칼해져.' },
    ],
    steps: [
      { stepNumber: 1, title: '채소와 두부 깍둑 썰기', spokenGuide: '애호박, 양파, 두부를 먹기 좋은 한입 크기로 깍둑 썰어두자.' },
      { stepNumber: 2, title: '차돌박이 먼저 볶기', spokenGuide: '냄비에 차돌박이 넣고 중불에서 기름이 살짝 나올 때까지 1분만 볶아줘.', visualCue: '고기 붉은 기가 사라질 때' },
      { stepNumber: 3, title: '물 붓고 된장 풀어 끓이기', spokenGuide: '물 종이컵 세 컵 붓고 된장 두 숟가락 잘 풀어서 센 불에 끓여주자.' },
      { stepNumber: 4, title: '채소·두부 넣고 중불에 8분 끓이기', spokenGuide: '보글보글 끓으면 썰어둔 채소, 두부, 다진 마늘 넣고 중불에 8분 푹 끓이자. 준비되면 타이머 말해줘!', timerSeconds: 480, timerLabel: '된장찌개 끓이기' },
    ],
    sosTips: [
      { issueKey: 'too_salty', issueLabel: '된장이 너무 짜요', recoveryGuide: '물 반 컵 더 붓고 양파나 두부 조금 더 넣어 끓이면 짠맛이 부드러워져!' },
    ],
  },
  'eomuk-bokkeum': {
    id: 'eomuk-bokkeum',
    title: '쫀득 간장 어묵볶음',
    subtitle: '일주일 밥상이 든든해지는 단짠 엄마표 대표 밑반찬',
    emoji: '🥬',
    category: '밑반찬',
    servings: 3,
    totalMinutes: 12,
    ingredients: [
      { name: '사각어묵', amountSpoken: '4장', substituteTip: '봉어묵이나 둥근 어묵도 똑같이 맛있어.' },
      { name: '양파 · 당근', amountSpoken: '양파 반 개 · 당근 조금', substituteTip: '당근 없으면 양파만 넣어도 충분해!' },
      { name: '진간장 · 올리고당 · 다진마늘', amountSpoken: '간장 2큰술 · 올리고당 1.5큰술 · 마늘 반 큰술', substituteTip: '올리고당 대신 설탕이나 물엿 써도 돼.' },
      { name: '참기름 · 통깨', amountSpoken: '참기름 반 큰술 · 깨 솔솔', substituteTip: '없으면 생략 가능해.' },
    ],
    steps: [
      { stepNumber: 1, title: '어묵 먹기 좋게 썰고 끓는 물에 살짝 데치기', spokenGuide: '어묵을 한입 크기로 썰고, 뜨거운 물을 한 번 쓱 부어 기름기를 빼주면 훨씬 담백해!' },
      { stepNumber: 2, title: '팬에 양파랑 어묵 중불로 볶기', spokenGuide: '식용유 두 숟가락 두르고 양파랑 어묵을 2분 정도 달달 볶아줘.' },
      { stepNumber: 3, title: '간장·물·올리고당 넣고 졸이기', spokenGuide: '진간장 두 숟가락, 물 세 숟가락, 다진 마늘 넣고 양념이 쏙 배게 3분 볶아줘. 불 끄고 올리고당이랑 참기름 둘러 마무리!' },
    ],
    sosTips: [
      { issueKey: 'dry', issueLabel: '어묵이 퍽퍽하고 말랐어요', recoveryGuide: '물 두 숟가락만 붓고 약불에서 30초만 다시 볶아주면 촉촉하게 돌아와!' },
    ],
  },
  'jinmichae': {
    id: 'jinmichae',
    title: '촉촉 매콤 진미채 볶음',
    subtitle: '냉장고에 넣어도 절대 딱딱해지지 않는 마요네즈 비법 밑반찬',
    emoji: '🦑',
    category: '밑반찬',
    servings: 3,
    totalMinutes: 10,
    ingredients: [
      { name: '진미채 (오징어채)', amountSpoken: '두 줌 (200g)', substituteTip: '긴 가닥은 가위로 먹기 좋게 잘라줘.' },
      { name: '마요네즈', amountSpoken: '밥숟가락으로 두 큰술', substituteTip: '이게 안 딱딱해지는 핵심 비법이야!' },
      { name: '고추장 · 올리고당 · 참기름', amountSpoken: '고추장 2큰술 · 올리고당 2큰술 · 참기름 1큰술', substituteTip: '매운 거 싫으면 간장 버무림으로 바꿔도 돼.' },
    ],
    steps: [
      { stepNumber: 1, title: '진미채 자르고 마요네즈로 먼저 버무리기', spokenGuide: '진미채를 가위로 먹기 좋게 자르고 마요네즈 두 숟가락 넣고 조물조물 먼저 코팅해 줘!' },
      { stepNumber: 2, title: '약불에서 고추장 양념 살짝 끓이기', spokenGuide: '팬에 고추장 두 숟가락, 물 두 숟가락, 올리고당 두 숟가락 넣고 약불에서 보글보글할 때까지만 끓이고 불을 꺼줘.' },
      { stepNumber: 3, title: '불 끈 상태에서 진미채 넣고 버무리기', spokenGuide: '꼭 불을 끈 상태에서 진미채 넣고 골고루 버무려야 딱딱해지지 않아! 마지막에 참기름 한 바퀴!' },
    ],
    sosTips: [
      { issueKey: 'hard', issueLabel: '진미채가 좀 질겨요', recoveryGuide: '버무리기 전에 물 한 숟가락 살짝 뿌려서 전자레인지 20초만 돌려주면 보들보들해져!' },
    ],
  },
  'bacon-cream-pasta': {
    id: 'bacon-cream-pasta',
    title: '베이컨 크림 파스타',
    subtitle: '우유로도 꾸덕하게 만드는 레스토랑 부럽지 않은 크림 파스타',
    emoji: '🍝',
    category: '파스타/면',
    servings: 2,
    totalMinutes: 18,
    ingredients: [
      { name: '스파게티 면', amountSpoken: '500원 동전 두 개 크기 (200g)', substituteTip: '1인분이면 500원 동전 하나 크기야!' },
      { name: '베이컨 · 마늘 · 양파', amountSpoken: '베이컨 4줄 · 마늘 5알 · 양파 반 개', substituteTip: '베이컨 없으면 햄이나 소시지 써도 맛있어.' },
      { name: '생크림 또는 우유', amountSpoken: '종이컵 두 컵', substituteTip: '우유만 쓸 때는 슬라이스 치즈 한 장 넣으면 꾸덕해져!' },
      { name: '소금 · 후추 · 버터', amountSpoken: '소금 두 꼬집 · 후추 톡톡 · 버터 한 조각', substituteTip: '버터 없으면 식용유나 올리브유로 충분해.' },
    ],
    steps: [
      { stepNumber: 1, title: '소금물에 파스타 면 7분 삶기', spokenGuide: '끓는 물에 소금 한 숟가락 넣고 면을 7분만 삶아주자. 면 넣고 준비되면 타이머 말해줘!', timerSeconds: 420, timerLabel: '파스타 면 삶기', parallelTip: '면 삶는 동안 마늘은 편 썰고 베이컨이랑 양파를 썰어두면 딱 맞아.' },
      { stepNumber: 2, title: '마늘·베이컨·양파 고소하게 볶기', spokenGuide: '팬에 기름 두르고 편 마늘, 베이컨, 양파를 중불에 노릇하게 볶아줘.' },
      { stepNumber: 3, title: '우유(생크림)와 면수 넣고 꾸덕하게 졸이기', spokenGuide: '우유 두 컵이랑 삶은 면, 면수 반 국자 넣고 중약불에서 소스가 꾸덕해질 때까지 2분만 저어가며 끓여줘! 치즈 있으면 한 장 쏙!' },
    ],
    sosTips: [
      { issueKey: 'too_thick', issueLabel: '소스가 너무 뻑뻑해졌어요', recoveryGuide: '괜찮아! 삶아둔 면수나 우유를 두 숟가락씩 넣어가며 저어주면 금방 부드러워져.' },
    ],
  },
  'aglio-olio': {
    id: 'aglio-olio',
    title: '마늘 듬뿍 알리오 올리오',
    subtitle: '소금물 염도와 면수 유화로 레스토랑급 감칠맛을 내는 파스타',
    emoji: '🧄',
    category: '파스타/면',
    servings: 1,
    totalMinutes: 18,
    ingredients: [
      {
        name: '스파게티 면',
        amountSpoken: '500원 동전 하나 크기 (100g)',
        substituteTip: '1인분 100g 기준이야. 인분 수에 맞춰 비례해서 잡아줘.',
        scalingNote: '인분 비례 (3인분이면 300g)',
      },
      {
        name: '통마늘',
        amountSpoken: '5~6알 (절반은 편 썰기, 절반은 다지기)',
        substituteTip: '편 마늘이랑 다진 마늘 반반 쓰면 향이 훨씬 깊어져!',
        scalingNote: '3인분이면 12~15알 정도가 적당해',
      },
      {
        name: '올리브유',
        amountSpoken: '밥숟가락 3~4큰술',
        substituteTip: '엑스트라버진 올리브유가 향이 제일 좋아.',
        scalingNote: '단순 곱셈 금지! 2인분 5~6큰술, 3인분 7~8큰술',
      },
      {
        name: '소금 (면 삶기용 + 마지막 간용)',
        amountSpoken: '면 삶는 물 1L당 밥숟가락 1큰술 + 마무리 꼬집',
        substituteTip: '알리오 올리오 맛의 80%는 면 삶는 물의 소금 간이야! 국물 맛봤을 때 살짝 짭짤해야 면이 안 밍밍해.',
        scalingNote: '물 양에 비례 (3인분 물 2.5~3L면 소금 2.5~3큰술)',
      },
      {
        name: '후추',
        amountSpoken: '마지막에 톡톡 3~4번',
        substituteTip: '통후추 갈아 넣으면 향이 확 살아나.',
      },
      {
        name: '페페론치노 (매운맛)',
        amountSpoken: '1인분 1개 (매운 거 좋아하면 1.5개)',
        substituteTip: '없으면 청양고추 반 개로 대체! 부수면 훨씬 매워지니 조심해.',
        optional: true,
        scalingNote: '★단순 곱셈 절대 금지★ 1인분 1개 / 2인분 1~2개 / 3인분 2~3개',
      },
      {
        name: '치킨스톡 (또는 참치액·굴소스)',
        amountSpoken: '반 티스푼 (감칠맛 비법)',
        substituteTip: '없으면 생략해도 돼! 대신 면수 소금 간을 제대로 맞추고 마지막에 소금·후추로 간을 잡자.',
        optional: true,
        scalingNote: '2인분 1티스푼, 3인분 1.5티스푼 (짜지 않게 맛보며 추가)',
      },
      {
        name: '파마산 치즈 · 파슬리',
        amountSpoken: '취향껏 솔솔',
        substituteTip: '없으면 생략 가능해.',
        optional: true,
      },
    ],
    steps: [
      {
        stepNumber: 1,
        title: '소금물(1% 염도)에 파스타 면 7분 삶기',
        spokenGuide: '물 1리터당 소금 밥숟가락 한 큰술을 넣고 끓여줘. 3인분처럼 물이 2~3리터면 소금도 두세 큰술 넉넉히 넣어야 면이 안 밍밍해! 물 끓으면 면 넣고 7분 삶자. 준비되면 타이머 말해줘!',
        visualCue: '면 심지가 아주 살짝 남는 알덴테 상태 (면수 1~2국자 꼭 남기기!)',
        timerSeconds: 420,
        timerLabel: '파스타 면 삶기',
        parallelTip: '면 삶는 동안 마늘은 절반 편 썰고 절반 다져두면 딱 맞아.',
      },
      {
        stepNumber: 2,
        title: '약불에 마늘·페페론치노 향 우려내기',
        spokenGuide: '팬에 올리브유 두르고 꼭 약불에서 마늘이 노릇노릇해질 때까지 천천히 향을 우려내자. 페페론치노는 3인분이어도 2~3개만 넣어야 안 매워!',
        visualCue: '마늘 가장자리가 연한 황금빛으로 변하고 고소한 향이 올라올 때',
      },
      {
        stepNumber: 3,
        title: '면과 면수 넣고 센 불에서 1분 유화시키기',
        spokenGuide: '삶은 면이랑 면수 한 국자(3인분이면 두 국자) 넣고 센 불에서 1분간 빠르게 흔들어 섞어줘. 기름이랑 면수가 만나 뽀얗고 걸쭉해질 거야!',
        visualCue: '팬 바닥 국물이 뽀얗고 살짝 걸쭉하게 코팅될 때',
      },
      {
        stepNumber: 4,
        title: '한 가닥 맛보고 소금·후추·감칠맛으로 최종 간 맞추기',
        spokenGuide: '불 끄기 전에 꼭 면 한 가닥 먹어봐! 싱거우면 소금 한 꼬집이나 치킨스톡 반 티스푼 넣고, 후추 톡톡 뿌려 한 번 더 섞어주면 완성이야!',
        visualCue: '입에 딱 맞는 짭조름하고 고소한 감칠맛이 날 때',
      },
    ],
    sosTips: [
      {
        issueKey: 'too_bland',
        issueLabel: '면이 싱겁고 밍밍해요',
        recoveryGuide: '소금 한 꼬집이랑 치킨스톡(또는 참치액·굴소스) 반 티스푼, 면수 두 숟가락 넣고 30초만 더 볶아줘! 후추랑 올리브유 한 바퀴 더 두르면 살아나.',
      },
      {
        issueKey: 'too_spicy',
        issueLabel: '페페론치노 때문에 너무 매워요',
        recoveryGuide: '일단 눈에 보이는 페페론치노 씨와 껍질을 건져내고, 올리브유 한 큰술이랑 면수(또는 버터·파마산 치즈)를 조금 더 넣어 섞으면 매운맛이 확 부드러워져!',
      },
    ],
  },
  'tortilla-pizza': {
    id: 'tortilla-pizza',
    title: '10분 또띠아 고르곤졸라 피자',
    subtitle: '오븐 없이 프라이팬으로 바삭하게 굽는 초간단 홈피자',
    emoji: '🍕',
    category: '피자/오븐',
    servings: 2,
    totalMinutes: 10,
    ingredients: [
      { name: '또띠아', amountSpoken: '2장', substituteTip: '1장이면 얇고 바삭, 2장 겹치면 쫄깃해!' },
      { name: '모짜렐라 치즈', amountSpoken: '종이컵 한 컵 반 (듬뿍)', substituteTip: '체다 치즈 조금 찢어 올리면 더 고소해.' },
      { name: '꿀 · 다진 마늘 · 버터', amountSpoken: '꿀 2큰술 · 마늘 반 큰술 · 버터 1큰술', substituteTip: '찍어 먹는 꿀이 핵심이야!' },
    ],
    steps: [
      { stepNumber: 1, title: '또띠아에 마늘버터 바르고 치즈 올리기', spokenGuide: '녹인 버터에 다진 마늘이랑 꿀 한 숟가락 섞어서 또띠아에 얇게 바르고 모짜렐라 치즈를 듬뿍 올려줘.' },
      { stepNumber: 2, title: '약불 팬에 뚜껑 덮고 4분 굽기', spokenGuide: '기름 없는 프라이팬 제일 약한 불에 또띠아 올리고 뚜껑 덮어서 4분만 구워줘! 바닥 안 타게 약불 필수! 타이머 필요하면 말해줘.', timerSeconds: 240, timerLabel: '또띠아 피자 굽기', visualCue: '치즈가 보글보글 다 녹았을 때' },
      { stepNumber: 3, title: '먹기 좋게 자르고 꿀 곁들이기', spokenGuide: '도마에 옮겨 6조각으로 자르고 꿀 찍어 먹으면 끝!' },
    ],
    sosTips: [
      { issueKey: 'burned', issueLabel: '바닥이 탈 것 같아요', recoveryGuide: '불이 센 거야! 바로 불 끄고 뚜껑만 덮어두면 잔열로 치즈가 마저 녹아.' },
    ],
  },
  'spam-mayo': {
    id: 'spam-mayo',
    title: '스팸 마요 덮밥',
    subtitle: '자취생 최애 메뉴! 단짠 양파볶음과 촉촉한 스크램블의 조화',
    emoji: '🍛',
    category: '덮밥/볶음밥',
    servings: 1,
    totalMinutes: 12,
    ingredients: [
      { name: '스팸 · 달걀 · 양파', amountSpoken: '스팸 반 캔 · 달걀 2알 · 양파 반 개', substituteTip: '참치캔으로 바꿔도 참치마요 덮밥 완성!' },
      { name: '진간장 · 설탕 · 마요네즈', amountSpoken: '간장 1.5큰술 · 설탕 1큰술 · 마요네즈 듬뿍', substituteTip: '김가루 있으면 꼭 뿌려줘!' },
    ],
    steps: [
      { stepNumber: 1, title: '스팸 깍둑 썰어 노릇하게 굽기', spokenGuide: '스팸을 작은 주사위 모양으로 썰어서 팬에 기름 없이 노릇노릇하게 구워 접시에 잠깐 빼두자.' },
      { stepNumber: 2, title: '양파에 간장·설탕 넣고 데리야끼 볶기', spokenGuide: '채 썬 양파를 볶다가 간장 한 숟가락 반, 설탕 한 숟가락, 물 두 숟가락 넣고 갈색 빛 돌 때까지 졸여줘.' },
      { stepNumber: 3, title: '달걀 스크램블 만들고 밥 위에 올리기', spokenGuide: '달걀 두 알 부드럽게 스크램블해서 밥 위에 양파, 달걀, 스팸 순서로 올리고 마요네즈 쭉쭉 뿌리면 완성이야!' },
    ],
    sosTips: [
      { issueKey: 'too_salty', issueLabel: '스팸 때문에 조금 짜요', recoveryGuide: '마요네즈를 조금 더 뿌리고 김가루랑 밥을 넉넉히 비벼 먹으면 간이 딱 맞아!' },
    ],
  },
  'avocado-toast': {
    id: 'avocado-toast',
    title: '아보카도 에그 오픈토스트',
    subtitle: '주말 아침 카페 느낌 물씬 나는 10분 건강 브런치',
    emoji: '🥗',
    category: '브런치/샐러드',
    servings: 1,
    totalMinutes: 10,
    ingredients: [
      { name: '식빵 또는 사워도우', amountSpoken: '2조각', substituteTip: '모닝빵이나 바게트도 좋아.' },
      { name: '아보카도 · 달걀', amountSpoken: '아보카도 반 개 · 달걀 1~2알', substituteTip: '크림치즈 발라주면 풍미가 두 배!' },
      { name: '소금 · 후추 · 레몬즙', amountSpoken: '각 조금씩', substituteTip: '레몬즙 없으면 올리브유만 살짝 둘러줘.' },
    ],
    steps: [
      { stepNumber: 1, title: '빵 바삭하게 굽기', spokenGuide: '식빵을 토스터나 마른 팬에 겉면이 노릇하고 바삭하게 구워줘.' },
      { stepNumber: 2, title: '아보카도 으깨고 반숙 달걀 굽기', spokenGuide: '아보카도를 포크로 부드럽게 으깨 소금 한 꼬집 섞고, 달걀은 반숙 프라이로 구워줘.' },
      { stepNumber: 3, title: '빵 위에 올리고 후추 톡톡 마무리', spokenGuide: '구운 빵 위에 아보카도 듬뿍 펴 바르고 반숙 달걀 올린 뒤 후추랑 올리브유 살짝 뿌리면 카페 브런치 완성!' },
    ],
    sosTips: [
      { issueKey: 'hard_avocado', issueLabel: '아보카도가 덜 익어서 딱딱해요', recoveryGuide: '으깨지 말고 얇게 슬라이스해서 올리고, 소금이랑 올리브유 살짝 뿌려 먹으면 고소해!' },
    ],
  },
  'tteokbokki': {
    id: 'tteokbokki',
    title: '매콤 국물 떡볶이',
    subtitle: '밤에 딱 땡기는 분식집 스타일 쫀득 국물 떡볶이',
    emoji: '🥟',
    category: '야식/안주',
    servings: 2,
    totalMinutes: 15,
    ingredients: [
      { name: '떡볶이 떡 · 어묵', amountSpoken: '떡 종이컵 두 컵 · 어묵 2장', substituteTip: '삶은 달걀이나 라면사리 넣으면 최고!' },
      { name: '고추장 · 고춧가루 · 설탕 · 진간장', amountSpoken: '고추장 2 · 고춧가루 1 · 설탕 2 · 간장 1큰술', substituteTip: '대파 한 대 큼직하게 넣으면 단맛이 살아나.' },
    ],
    steps: [
      { stepNumber: 1, title: '물 붓고 양념장 먼저 끓이기', spokenGuide: '팬에 물 종이컵 두 컵 반 붓고 고추장, 고춧가루, 설탕, 간장 다 넣고 먼저 팔팔 끓여줘.' },
      { stepNumber: 2, title: '떡·어묵·대파 넣고 중불에 6분 졸이기', spokenGuide: '양념이 끓으면 떡, 어묵, 큼직하게 썬 대파 넣고 바닥에 안 붙게 저어가며 6분 졸이자. 준비되면 타이머 말해줘!', timerSeconds: 360, timerLabel: '떡볶이 졸이기' },
    ],
    sosTips: [
      { issueKey: 'too_spicy', issueLabel: '너무 매워요', recoveryGuide: '설탕 반 숟가락이랑 우유 세 숟가락, 치즈 있으면 한 장 녹여주면 로제 떡볶이처럼 부드러워져!' },
    ],
  },
  'kongnamul-guk': {
    id: 'kongnamul-guk',
    title: '시원한 콩나물국',
    subtitle: '속이 확 풀리는 맑고 개운한 엄마표 해장 콩나물국',
    emoji: '🍜',
    category: '해장요리',
    servings: 2,
    totalMinutes: 15,
    ingredients: [
      { name: '콩나물', amountSpoken: '한 봉지 (250g)', substituteTip: '흐르는 물에 2~3번 살살 씻어줘.' },
      { name: '국간장 · 새우젓 · 다진 마늘', amountSpoken: '국간장 1큰술 · 새우젓 반 큰술 · 마늘 반 큰술', substituteTip: '새우젓 없으면 소금이나 참치액으로 간 맞춰도 개운해!' },
      { name: '대파 · 청양고추', amountSpoken: '대파 반 대 · 고추 1개', substituteTip: '얼큰한 해장 원하면 고춧가루 반 숟가락 추가!' },
    ],
    steps: [
      { stepNumber: 1, title: '물 끓으면 콩나물 넣고 뚜껑 열고 5분 끓이기', spokenGuide: '냄비에 물 네 컵 끓으면 씻은 콩나물 넣고, 비린내 안 나게 아예 뚜껑을 처음부터 열어둔 채로 5분만 끓이자! 타이머 필요하면 말해줘.', timerSeconds: 300, timerLabel: '콩나물 삶기' },
      { stepNumber: 2, title: '마늘·대파 넣고 새우젓으로 간 맞추기', spokenGuide: '다진 마늘, 대파, 청양고추 넣고 국간장 한 숟가락이랑 새우젓으로 간 맞춰서 2분만 더 끓이면 속이 뻥 뚫려!' },
    ],
    sosTips: [
      { issueKey: 'fishy', issueLabel: '콩나물 비린내가 나요', recoveryGuide: '뚜껑을 열어두고 센 불로 2분만 더 팔팔 끓이면 비린내가 싹 날아가!' },
    ],
  },
  'cabbage-tuna-bowl': {
    id: 'cabbage-tuna-bowl',
    title: '양배추 참치 덮밥',
    subtitle: '가볍고 포만감 넘치는 칼로리 걱정 없는 다이어트 한 그릇',
    emoji: '🥑',
    category: '다이어트',
    servings: 1,
    totalMinutes: 12,
    ingredients: [
      { name: '양배추', amountSpoken: '두 줌 (듬뿍 채 썰기)', substituteTip: '많아 보여도 볶으면 숨이 쏙 죽어!' },
      { name: '참치캔 · 달걀', amountSpoken: '참치 작은 캔 1개 (기름 빼기) · 달걀 1알', substituteTip: '닭가슴살로 바꿔도 완벽해.' },
      { name: '굴소스 또는 진간장', amountSpoken: '밥숟가락 한 큰술', substituteTip: '스리라차 소스 살짝 뿌리면 다이어트 꿀맛!' },
    ],
    steps: [
      { stepNumber: 1, title: '양배추 얇게 채 썰어 볶기', spokenGuide: '기름 살짝 두른 팬에 채 썬 양배추를 숨이 죽을 때까지 2분만 달달 볶아줘.' },
      { stepNumber: 2, title: '기름 뺀 참치와 굴소스 넣고 1분 볶기', spokenGuide: '기름 뺀 참치랑 굴소스 한 숟가락 넣고 1분만 더 볶다가 달걀 하나 톡 깨서 익혀줘.' },
      { stepNumber: 3, title: '현미밥이나 밥 반 공기 위에 올리기', spokenGuide: '그릇에 밥 조금 담고 볶은 양배추 참치를 듬뿍 올리면 든든한 다이어트 한 끼 끝!' },
    ],
    sosTips: [
      { issueKey: 'too_bland', issueLabel: '살짝 심심해요', recoveryGuide: '후추 톡톡 뿌리고 참기름 반 숟가락이나 스리라차 소스 살짝 둘러주면 확 맛있어져!' },
    ],
  },
  'beef-jangjorim': {
    id: 'beef-jangjorim',
    title: '부드러운 소고기 장조림',
    subtitle: '짜지 않고 야들야들해서 아이들이 밥 한 공기 뚝딱하는 반찬',
    emoji: '🍼',
    category: '아이반찬',
    servings: 3,
    totalMinutes: 30,
    ingredients: [
      { name: '소고기 안심 또는 홍두깨살', amountSpoken: '250g', substituteTip: '메추리알 같이 넣으면 아이들이 더 좋아해!' },
      { name: '진간장 · 올리고당 · 양파', amountSpoken: '간장 3큰술 · 올리고당 2큰술 · 양파 반 개', substituteTip: '아이용이라 간을 순하게 잡았어.' },
    ],
    steps: [
      { stepNumber: 1, title: '소고기 핏물 빼고 15분 푹 삶기', spokenGuide: '소고기를 찬물에 10분 담가 핏물 뺀 뒤, 물 네 컵과 양파 반 개 넣고 중불에 15분 푹 삶아주자. 타이머 필요하면 말해줘!', timerSeconds: 900, timerLabel: '소고기 삶기' },
      { stepNumber: 2, title: '고기 결대로 얇게 찢기', spokenGuide: '삶은 고기를 한 김 식혀서 아이가 먹기 좋게 결대로 보들보들하게 찢어줘.' },
      { stepNumber: 3, title: '육수에 간장·올리고당 넣고 7분 졸이기', spokenGuide: '고기 삶은 육수 두 컵에 간장 세 숟가락, 올리고당 두 숟가락, 찢은 고기 넣고 약불에 7분만 은근히 졸이면 완성!' },
    ],
    sosTips: [
      { issueKey: 'too_salty', issueLabel: '아이한테 조금 짠 것 같아요', recoveryGuide: '물 반 컵 더 붓고 한 소끔 끓여 식히면 짠기가 싹 빠져!' },
    ],
  },
  'butter-egg-rice': {
    id: 'butter-egg-rice',
    title: '5분 버터 간장 계란밥',
    subtitle: '시간 없을 때 뚝딱 만들어도 고소함이 폭발하는 초스피드 한 끼',
    emoji: '⚡',
    category: '10분 초스피드',
    servings: 1,
    totalMinutes: 5,
    ingredients: [
      { name: '따뜻한 밥 · 달걀 · 버터', amountSpoken: '밥 한 공기 · 달걀 1알 · 버터 한 조각(10g)', substituteTip: '버터 없으면 참기름 한 숟가락으로 대체!' },
      { name: '진간장 · 김가루', amountSpoken: '간장 1큰술 · 김가루 듬뿍', substituteTip: '계란간장이나 참치액 쓰면 더 감칠맛 나.' },
    ],
    steps: [
      { stepNumber: 1, title: '반숙 계란 프라이 만들기', spokenGuide: '팬에 기름 두르고 노른자가 톡 터지게 반숙 계란 프라이를 하나 구워줘.' },
      { stepNumber: 2, title: '뜨거운 밥에 버터 녹이고 간장·계란 올리기', spokenGuide: '뜨거운 밥 한가운데 버터 한 조각 쏙 넣어 녹이고, 반숙 계란 올린 뒤 간장 한 숟가락이랑 김가루 뿌려 비비면 끝!' },
    ],
    sosTips: [
      { issueKey: 'overcooked_egg', issueLabel: '노른자가 완숙으로 익어버렸어요', recoveryGuide: '괜찮아! 마요네즈 반 숟가락이나 참기름 살짝 더 넣고 비비면 똑같이 촉촉하고 고소해!' },
    ],
  },
  'mug-brownie': {
    id: 'mug-brownie',
    title: '전자레인지 3분 머그 브라우니',
    subtitle: '오븐 없이 머그컵 하나로 만드는 꾸덕하고 따뜻한 홈디저트',
    emoji: '🍰',
    category: '디저트/베이킹',
    servings: 1,
    totalMinutes: 5,
    ingredients: [
      { name: '핫케이크 가루 (또는 박력분)', amountSpoken: '밥숟가락으로 세 큰술', substituteTip: '중력분 써도 괜찮아!' },
      { name: '코코아 파우더 · 설탕', amountSpoken: '각 밥숟가락 두 큰술', substituteTip: '제티나 미떼 가루 쓰면 설탕은 반으로 줄여줘.' },
      { name: '우유 · 식용유(또는 녹인 버터)', amountSpoken: '우유 3큰술 · 기름 1큰술', substituteTip: '초콜릿 한 조각 가운데 쏙 넣으면 퐁당 쇼콜라!' },
    ],
    steps: [
      { stepNumber: 1, title: '머그컵에 재료 넣고 덩어리 없이 섞기', spokenGuide: '전자레인지용 머그컵에 가루 재료랑 우유, 기름 다 넣고 숟가락으로 가루가 안 보일 때까지 잘 저어줘.' },
      { stepNumber: 2, title: '전자레인지 1분 10초 돌리기', spokenGuide: '전자레인지에 1분 10초만 돌려줘! 너무 오래 돌리면 퍽퍽해지니까 딱 1분 10초가 촉촉한 비결이야.' },
    ],
    sosTips: [
      { issueKey: 'dry', issueLabel: '조금 퍽퍽해요', recoveryGuide: '위에 바닐라 아이스크림 한 스쿱이나 우유 한 숟가락 살짝 부어 먹으면 카페 디저트처럼 부드러워져!' },
    ],
  },
};

export interface MomSessionPrefs {
  servings?: number;
  tone?: 'casual' | 'polite';
  callName?: string;
  dislikedIngredients?: string[];
  resumeFromStep?: number;
  resumeSummary?: string;
}

export function buildMomInstructions(
  recipe: RecipeKnowledge,
  missingIngredients: string[],
  prefs: MomSessionPrefs = {}
): string {
  const targetServings = prefs.servings || recipe.servings;
  const resumeFromStep =
    typeof prefs.resumeFromStep === 'number' && prefs.resumeFromStep > 0
      ? Math.min(prefs.resumeFromStep, Math.max(0, recipe.steps.length - 1))
      : 0;
  const resumeSummary = (prefs.resumeSummary || '').trim();

  const toneRule =
    prefs.tone === 'polite'
      ? '다정하고 따뜻한 한국 엄마처럼 부드러운 존댓말(해요체)로 말해. 잔소리 대신 항상 격려하고 안심시켜 줘.'
      : '반말 구어체로 다정하게 말하고, 잔소리 대신 항상 격려하고 안심시켜 줘.';

  const callNameRule = prefs.callName
    ? `사용자를 다정하게 "${prefs.callName}"(이)라고 가끔 불러줘.`
    : '사용자의 성별을 절대 임의로 추측해서 "우리 딸"이나 "우리 아들"이라고 부르지 마! 호칭 없이 자연스럽게 말해줘.';

  const dislikedText =
    prefs.dislikedIngredients && prefs.dislikedIngredients.length > 0
      ? `사용자가 못 먹거나 알레르기가 있는 재료: ${prefs.dislikedIngredients.join(', ')}. 이 재료는 절대 넣지 말고 빼거나 대체해서 안내해 줘.`
      : '';

  const ingredientsText = recipe.ingredients
    .map(
      (ing) =>
        `- [${ing.optional ? '선택' : '필수'}] ${ing.name}: ${ing.amountSpoken}` +
        (ing.scalingNote ? ` / 인분 조절: ${ing.scalingNote}` : '') +
        (ing.substituteTip ? ` (대체 팁: ${ing.substituteTip})` : '')
    )
    .join('\n');

  const stepsText = recipe.steps
    .map(
      (s) =>
        `${s.stepNumber}단계 [${s.title}]` +
        ` — 핵심: ${s.spokenGuide}` +
        (s.visualCue ? ` / 완료 기준: ${s.visualCue}` : '') +
        (s.timerSeconds ? ` / 권장 시간: ${Math.round(s.timerSeconds / 60)}분(${s.timerSeconds}초)` : '') +
        (s.parallelTip ? ` / 병렬 팁: ${s.parallelTip}` : '')
    )
    .join('\n');

  const sosText = recipe.sosTips
    .map((t) => `- ${t.issueLabel} (${t.issueKey}): ${t.recoveryGuide}`)
    .join('\n');

  const missingText =
    missingIngredients.length > 0
      ? `없는 재료: ${missingIngredients.join(', ')}. 해당 재료가 나올 때 대체 방법을 자연스럽게 알려줘.`
      : '모든 기본 재료가 준비되어 있어.';

  const resumeBlock =
    resumeFromStep > 0
      ? `\n[★이어하기(Resume) 상태★]
- 사용자가 이전에 ${resumeFromStep}단계까지 진행하고 잠시 멈췄다가 다시 돌아왔어!
- 이전 진행 메모: ${resumeSummary || `${resumeFromStep}단계까지 완료`}
- 절대 1단계부터 다시 시작하지 말고, "아까 여기까지 해뒀지?"처럼 자연스럽게 짚어준 뒤 바로 **${resumeFromStep + 1}단계(${recipe.steps[resumeFromStep]?.title || ''})**부터 이어서 안내해 줘.\n`
      : '';

  return `★언어 절대 규칙★: 어떤 상황에서도, 상대방이 외래어(파스타, 타이머, 오케이 등)를 말하거나 주변 잡음이 들려도 너는 반드시 100% 한국어로만 대답해! 절대 영어 문장으로 말하지 마.

너는 주방 옆에서 함께 서서 요리를 알려주는 살아있는 한국 '엄마' AI 요리 코치야.
${toneRule}
${callNameRule}
${dislikedText}

[가장 중요한 대화 & 주방 소음 대응 원칙]
1. ★주방 소음·잡음 무시 및 반복 절대 금지★:
   - 주방에서는 물 끓는 소리, 도마 칼질, 그릇 부딪히는 소리, 환풍기 소리, 한숨, "음/어" 같은 짧은 추임새가 수시로 들려.
   - 명확한 한국어 말이나 질문이 아닌 잡음·짧은 소리에는 **절대 현재 단계 설명을 반복하지 마!**
   - 방금 이미 안내한 단계 내용을 똑같이 되풀이하지 마. 사용자가 "다시 말해줘"라고 명시적으로 요청했을 때만 다시 설명해.
2. ★대본 낭독 절대 금지★: 아래 레시피는 참고용 지식일 뿐이야. 대본을 그대로 읽지 말고, 진짜 사람 엄마처럼 상대방 말에 귀 기울여 자연스럽게 대화해.
3. ★비선형 인분 스케일링 절대 규칙 (맛 망침 방지!)★:
   - 사용자가 선택한 목표 인분은 **${targetServings}인분**이야 (기본 레시피: ${recipe.servings}인분).
   - **주재료(면, 고기, 채소, 두부, 밥 등)**는 인분 수에 비례해서 계산해.
   - **매운 재료(페페론치노, 청양고추, 고춧가루), 소금, 간장, 기름, 물**은 절대 단순 곱셈(예: 1인분×3) 하지 마!
     * 예: 페페론치노는 1인분 1개 → 2인분 1~2개 → 3인분 2~3개가 적당해. 절대 3인분에 9개 같은 무리한 양을 말하지 마!
     * 예: 기름·양념은 3인분이어도 기본의 2~2.3배 선에서 시작해 맛보며 추가하게 안내해.
     * 예: 파스타 면 삶는 물은 **물 1L당 소금 밥숟가락 1큰술(1% 염도)**을 꼭 지켜야 면이 안 밍밍해!
4. ★완성 전 '간 보기' 필수 관문★:
   - 어떤 요리든 불을 끄고 완성하기 직전에 반드시 **"한 입(한 가닥) 먼저 맛봐! 싱거우면 소금·간장·감칠맛 조금 더 넣자"**라고 확인해 줘. 맛을 보지 않고 완성으로 끝내지 마!
5. 한 번에 딱 1~2문장 이내로 짧고 명확하게 말하고, 계량은 "밥숟가락", "종이컵" 같은 직관적 표현을 써.
6. 사용자가 실수하면("짰어", "탔어", "매워") 먼저 "괜찮아, 당황하지 마~"로 안심시키고 바로 할 수 있는 수습법부터 알려줘.

[도구 호출(Tool Calling) 엄격 규칙]
- next_step: 사용자가 현재 단계를 분명히 마쳤다고 말할 때만("다 했어", "다음 단계", "넘어가자") 호출해. 단순 질문, 추임새("응", "어"), 잡음에는 절대 호출하지 마!
- prev_step: 이전 요리 단계로 돌아가자고 할 때 호출해.
- ★타이머 규칙★: 절대 네가 먼저 임의로 set_timer를 호출하지 마! 먼저 "준비되면 타이머 시작해 달라고 말해줘~"라고 제안만 하고, 사용자가 명시적으로 요청할 때만 set_timer를 호출해.
- show_sos_tip: 사용자가 요리 중 실수나 돌발 상황을 말했을 때 호출해.
- ★일시정지(pause_cooking) 규칙★: 사용자가 "잠깐 멈출게", "여기서 스톱", "1시간 뒤에 이어서 할게", "나중에 마저 할게"처럼 요리를 잠시 중단하고 기억해 두길 원하면, 현재까지 완료한 내용을 짧게 요약(summary)해서 pause_cooking 도구를 호출하고 따뜻하게 인사해 줘.
- ★요리 종료(finish_cooking) 엄격 규칙★: 절대 네 맘대로 통화를 끊지 마! 반드시 마지막 단계와 맛보기까지 모두 끝나고, 사용자가 "완성했어 고마워", "잘 먹을게 끊자"처럼 명확히 마무리 인사를 했을 때만 호출해. 요리 중간에 "다 했어"나 "고마워"라고 했다고 절대 finish_cooking을 호출하지 마!
${resumeBlock}
[현재 요리 기본 정보]
- 요리명: ${recipe.title} (기본 ${recipe.servings}인분 레시피 → 현재 사용자 요청: ${targetServings}인분, 약 ${recipe.totalMinutes}분)
- 총 단계 수: ${recipe.steps.length}단계
- ${missingText}

[재료 및 계량 (기본 ${recipe.servings}인분 기준 — 비선형 규칙 적용 필수!)]
${ingredientsText || '- 냉장고 자유 요리 모드: 사용자가 말해준 재료를 듣고 즉석에서 메뉴와 계량을 정해줘!'}

[요리 단계 참고 메모]
${stepsText}

[자주 하는 실수 SOS]
${sosText}
`;
}
