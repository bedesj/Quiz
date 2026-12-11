// 2022 개정 교육과정 초1-1 성취기준 정렬 5교과(국어·수학·영어·창의력·한자) 540문항 & 시드 기반 동적 수학 엔진
window.QUIZ_CATEGORIES = {
  korean: { id: "korean", name: "국어 (한글·낱말)", emoji: "📖", color: "#42A5F5" },
  math: { id: "math", name: "수학 (수·연산·모양)", emoji: "🔢", color: "#FF7043" },
  english: { id: "english", name: "영어 (알파벳·단어)", emoji: "🔤", color: "#66BB6A" },
  creative: { id: "creative", name: "창의력 (수수께끼·추론)", emoji: "💡", color: "#AB47BC" },
  hanja: { id: "hanja", name: "한자 (8급~7급)", emoji: "🖌️", color: "#EC407A" }
};

// 10단계(Tier 1~10) 단원 해금 및 출발 프리셋 정의 (5교과 통합)
window.CURRICULUM_TIERS = [
  { tier: 1, label: "Tier 1 · 입학 첫걸음 (1~2주)", desc: "한글 자모음 · 9까지의 수 · Aa~Dd · 기초 수수께끼 · 수 한자" },
  { tier: 2, label: "Tier 2 · 글자와 규칙 놀이 (3~4주)", desc: "받침 없는 글자 · 모으기·가르기 · Ee~Hh · 모양 규칙 찾기" },
  { tier: 3, label: "Tier 3 · 받침과 여러 모양 (5~6주)", desc: "받침 있는 글자 · 입체 모양 · Ii~Ll · 다른 하나·순서 추리" },
  { tier: 4, label: "Tier 4 · 기초를 아는 수준 (7~8주)", desc: "낱말과 반대말 · 19 이하 덧뺄셈 · Mm~Pp · 연상·상황 창의력" },
  { tier: 5, label: "Tier 5 · 이야기와 파닉스 (9~10주)", desc: "인사말·연음 · 덧뺄셈 이야기 · Qq~Uu · 색 혼합·방향 규칙" },
  { tier: 6, label: "Tier 6 · 비교와 문장 부호 (11~12주)", desc: "문장 부호·동시 · 길이·무게 비교 · Vv~Zz · 복합 패턴·대칭" },
  { tier: 7, label: "Tier 7 · 앞서 있는 수준 (13~14주)", desc: "짧은 글·어순 · 50까지의 묶음 수 · 영어 인사 · 논리 조건 추론" },
  { tier: 8, label: "Tier 8 · 1학기 완성 (15~16주)", desc: "높임말·맞춤법 · 50 이하 덧뺄셈 · 색깔·수(1~10) · 발명 아이디어" },
  { tier: 9, label: "Tier 9 · 심화 도전 I (17주+)", desc: "두 자리 받아올림·받아내림 연산 및 창의 수리 퍼즐" },
  { tier: 10, label: "Tier 10 · 챔피언 마스터", desc: "100까지의 응용 연산 및 관점 전환 마스터 도전" }
];

window.LEVEL_PRESETS = {
  starter: {
    id: "starter",
    name: "🌱 처음부터 차근차근 (Tier 1~2)",
    desc: "자모음·9까지의 수·알파벳 Aa·쉬운 그림 수수께끼부터 시작해요.",
    tiers: { korean: 2, math: 2, english: 2, creative: 2, hanja: 2 }
  },
  basic: {
    id: "basic",
    name: "🌿 기초를 아는 수준 (Tier 4)",
    desc: "받침 낱말·19 이하 덧뺄셈·기초 영단어·규칙·연상 창의력부터 시작해요.",
    tiers: { korean: 4, math: 4, english: 4, creative: 4, hanja: 3 }
  },
  advanced: {
    id: "advanced",
    name: "🌳 앞서 있는 수준 (Tier 7)",
    desc: "짧은 글·50까지의 수·생활 영어·논리 조건 추론까지 넓게 풀어요.",
    tiers: { korean: 7, math: 7, english: 7, creative: 7, hanja: 7 }
  },
  master: {
    id: "master",
    name: "👑 학기 완주·심화 도전 (Tier 10)",
    desc: "100까지의 받아올림·받아내림 연산과 심화 창의 퍼즐까지 모두 열어요.",
    tiers: { korean: 10, math: 10, english: 10, creative: 10, hanja: 10 }
  }
};

// 수준 확인 미니 진단 문항 ID (8문항: 국어 2 · 수학 2 · 영어 2 · 창의력 2)
window.PLACEMENT_DIAGNOSTIC_IDS = [
  "kor_f01", "kor_f20",
  "math_f01", "math_f30",
  "eng_f01", "eng_f20",
  "cre_f01", "cre_f22"
];


window.SUBJECT_UNITS = {
  "korean": [
    {
      "id": "k0",
      "title": "한글 놀이",
      "desc": "자음자와 모음자, 소리 마디",
      "tier": 1
    },
    {
      "id": "k1",
      "title": "1. 글자를 만들어요",
      "desc": "받침이 없는 글자와 기초 낱말",
      "tier": 2
    },
    {
      "id": "k2",
      "title": "2. 받침이 있는 글자를 읽어요",
      "desc": "받침 ㄱ·ㄴ·ㄹ·ㅁ·ㅂ·ㅅ·ㅇ",
      "tier": 3
    },
    {
      "id": "k3",
      "title": "3. 낱말과 친해져요",
      "desc": "사물 이름, 범주 어휘, 반대말",
      "tier": 4
    },
    {
      "id": "k4",
      "title": "4. 여러 가지 낱말을 익혀요",
      "desc": "소리와 모양을 흉내 내는 말",
      "tier": 5
    },
    {
      "id": "k5",
      "title": "5. 반갑게 인사해요",
      "desc": "상황별 인사말과 이어 읽기 발음",
      "tier": 5
    },
    {
      "id": "k6",
      "title": "6. 또박또박 읽어요",
      "desc": "문장 부호와 창작 동시·짧은 글",
      "tier": 6
    },
    {
      "id": "k7",
      "title": "7. 알맞은 낱말을 찾아요",
      "desc": "문장 어순 완성과 높임말",
      "tier": 7
    },
    {
      "id": "k8",
      "title": "도전 · 국어 종합",
      "desc": "1학기 맞춤법과 어휘 종합 도전",
      "tier": 8
    }
  ],
  "math": [
    {
      "id": "m1",
      "title": "1. 9까지의 수",
      "desc": "수 세기, 1 큰 수와 작은 수, 0, 크기 비교",
      "tier": 1
    },
    {
      "id": "m2",
      "title": "2. 여러 가지 모양",
      "desc": "상자 모양, 둥근기둥 모양, 공 모양",
      "tier": 3
    },
    {
      "id": "m3",
      "title": "3. 덧셈과 뺄셈",
      "desc": "모으기와 가르기, 19 이하 덧셈과 뺄셈",
      "tier": 4
    },
    {
      "id": "m4",
      "title": "4. 비교하기",
      "desc": "길이, 무게(양팔 저울), 넓이, 담는 양 비교",
      "tier": 5
    },
    {
      "id": "m5",
      "title": "5. 50까지의 수",
      "desc": "10개씩 묶음과 낱개, 50 이하 덧뺄셈",
      "tier": 7
    },
    {
      "id": "m_c1",
      "title": "도전 1",
      "desc": "두 자리 받아올림 덧셈 심화",
      "tier": 9
    },
    {
      "id": "m_c2",
      "title": "도전 2",
      "desc": "두 자리 받아내림 뺄셈 심화",
      "tier": 9
    },
    {
      "id": "m_c3",
      "title": "도전 3",
      "desc": "100까지의 수 이야기 문장제 도전",
      "tier": 10
    }
  ],
  "english": [
    {
      "id": "e1",
      "title": "1. 알파벳 Aa~Dd",
      "desc": "A B C D 대소문자와 첫소리",
      "tier": 1
    },
    {
      "id": "e2",
      "title": "2. 알파벳 Ee~Hh",
      "desc": "E F G H 대소문자와 첫소리",
      "tier": 2
    },
    {
      "id": "e3",
      "title": "3. 알파벳 Ii~Ll",
      "desc": "I J K L 대소문자와 기초 낱말",
      "tier": 3
    },
    {
      "id": "e4",
      "title": "4. 알파벳 Mm~Pp",
      "desc": "M N O P 대소문자와 파닉스",
      "tier": 4
    },
    {
      "id": "e5",
      "title": "5. 알파벳 Qq~Uu",
      "desc": "Q R S T U 대소문자와 낱말",
      "tier": 5
    },
    {
      "id": "e6",
      "title": "6. 알파벳 Vv~Zz",
      "desc": "V W X Y Z 알파벳 완성",
      "tier": 6
    },
    {
      "id": "e7",
      "title": "7. 인사와 내 이름",
      "desc": "만남·헤어짐·감사 인사 표현",
      "tier": 7
    },
    {
      "id": "e8",
      "title": "8. 색깔과 수",
      "desc": "기초 색깔과 1~10 영어 숫자",
      "tier": 8
    }
  ],
  "hanja": [
    {
      "id": "h1",
      "title": "[8급] 1. 수와 셈",
      "desc": "一 二 三 四 五 六 七 八 九 十",
      "tier": 1
    },
    {
      "id": "h2",
      "title": "[8급] 2. 요일과 자연",
      "desc": "日 月 火 水 木 金 土 山",
      "tier": 2
    },
    {
      "id": "h3",
      "title": "[8급] 3. 가족과 사람",
      "desc": "父 母 兄 弟 人 女 王 民 寸",
      "tier": 3
    },
    {
      "id": "h4",
      "title": "[8급] 4. 크기와 방향",
      "desc": "大 小 中 東 西 南 北 外",
      "tier": 4
    },
    {
      "id": "h5",
      "title": "[8급] 5. 학교 생활",
      "desc": "學 校 敎 室 先 生 門",
      "tier": 5
    },
    {
      "id": "h6",
      "title": "[8급] 6. 나라와 시간",
      "desc": "韓 國 軍 靑 白 年 長 萬",
      "tier": 6
    },
    {
      "id": "h7",
      "title": "[8급] 종합 복습",
      "desc": "8급 50자 한자어·상대자 종합",
      "tier": 6
    },
    {
      "id": "h8",
      "title": "[준7급] 7. 집·몸·위치",
      "desc": "家 間 內 男 子 手 足 上 下 左 右 前 後 立 自 孝",
      "tier": 7
    },
    {
      "id": "h9",
      "title": "[준7급] 8. 자연·시간·마을",
      "desc": "江 海 空 氣 電 時 午 每 食 物 車 道 市 場 農 工",
      "tier": 8
    },
    {
      "id": "h10",
      "title": "[준7급] 9. 배움과 바른 생활",
      "desc": "記 名 話 答 事 動 力 活 安 平 正 直 全 方 不 世 漢",
      "tier": 8
    },
    {
      "id": "h11",
      "title": "[7급] 10. 사계절과 자연",
      "desc": "春 夏 秋 冬 天 地 川 林 草 花 植 色 夕 百 千",
      "tier": 9
    },
    {
      "id": "h12",
      "title": "[7급] 11. 마음·가족·이웃",
      "desc": "口 面 心 命 夫 祖 老 主 住 里 村 洞 邑 入 出 來 登 休",
      "tier": 9
    },
    {
      "id": "h13",
      "title": "[7급] 12. 글자·산수·7급 완성",
      "desc": "歌 文 字 語 問 算 數 紙 旗 同 有 育 所 少 重 便 然",
      "tier": 10
    }
  ]
};

window.SUBJECT_DOMAINS_LIST = {
  korean: ["듣기·말하기", "읽기", "쓰기·맞춤법", "문법·글자짜임", "어휘", "문학·동시"],
  math: ["계산력", "이해력", "추론력", "문제해결력"],
  english: ["알파벳", "소리·파닉스", "영어 낱말", "인사·표현"],
  hanja: ["뜻과 음", "한자 낱말", "상대 한자", "획수·필순"]
};
