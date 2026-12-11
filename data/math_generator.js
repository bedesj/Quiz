// mulberry32 결정론적 시드 난수 생성기 (오답 간격 복습 시 동일한 수식·보기 100% 재현)
window.createSeededRng = function (seed) {
  var a = (Number(seed) >>> 0) || 123456789;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// 단원 티어(Tier 1~10)와 시드(seed)에 맞춰 생성되는 초1-1 맞춤형 동적 수학 문항 생성기
// Tier 1~8에서는 50을 초과하는 수가 절대 생성되지 않으며, Tier 9~10에서만 100 이하 심화 연산이 열립니다.
window.generateDynamicMathQuestion = function (maxTier, explicitSeed) {
  var tier = Number(maxTier);
  if (!tier || tier < 1) tier = 4;
  var seed = (explicitSeed !== undefined && explicitSeed !== null)
    ? (Number(explicitSeed) >>> 0)
    : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
  if (seed === 0) seed = 20270302;
  var rng = window.createSeededRng(seed);

  var a, b, ans, op, unit, qText, hint, ttsKo, maxBound;

  if (tier <= 2) {
    // Tier 1~2: 9 이하의 모으기·가르기 기초 덧셈·뺄셈
    maxBound = 9;
    if (rng() < 0.6) {
      a = Math.floor(rng() * 7) + 1; // 1..7
      b = Math.floor(rng() * (9 - a)) + 1; // a+b <= 9
      ans = a + b;
      op = "+";
      hint = "손가락 " + a + "개에 " + b + "개를 더 펴서 모두 몇 개인지 세어 보세요!";
    } else {
      a = Math.floor(rng() * 7) + 3; // 3..9
      b = Math.floor(rng() * (a - 1)) + 1;
      ans = a - b;
      op = "-";
      hint = "구슬 " + a + "개 중에서 " + b + "개를 덜어 내면 몇 개가 남을까요?";
    }
    unit = "m1";
    qText = a + " " + op + " " + b + " = ?";
  } else if (tier <= 5) {
    // Tier 3~5: 19 이하의 기초 덧셈·뺄셈
    maxBound = 19;
    if (rng() < 0.55) {
      a = Math.floor(rng() * 12) + 2; // 2..13
      b = Math.floor(rng() * (19 - a)) + 1;
      ans = a + b;
      op = "+";
      hint = "10을 먼저 채운 다음 남은 수를 더하면 훨씬 쉽게 계산할 수 있어요!";
    } else {
      a = Math.floor(rng() * 12) + 8; // 8..19
      b = Math.floor(rng() * (a - 2)) + 1;
      ans = a - b;
      op = "-";
      hint = a + "에서 거꾸로 " + b + "칸 내려가 보세요!";
    }
    unit = "m3";
    qText = a + " " + op + " " + b + " = ?";
  } else if (tier <= 8) {
    // Tier 6~8: 50 이하의 받아올림·받아내림 없는 두 자리 수 연산 (초1-1 상한 50 엄수!)
    maxBound = 50;
    if (rng() < 0.55) {
      var tensA = Math.floor(rng() * 4) + 1; // 1..4 (10..40)
      var onesA = Math.floor(rng() * 8); // 0..7
      var maxTensB = 4 - tensA;
      var tensB = maxTensB > 0 ? Math.floor(rng() * (maxTensB + 1)) : 0;
      var onesB = Math.floor(rng() * (9 - onesA)) + 1;
      a = tensA * 10 + onesA;
      b = tensB * 10 + onesB;
      if (a + b > 50) {
        b = 50 - a;
      }
      ans = a + b;
      op = "+";
      hint = "10개씩 묶음끼리 더하고 낱개끼리 더하면 금방 풀 수 있어요!";
    } else {
      var tA = Math.floor(rng() * 4) + 1; // 1..4
      var oA = Math.floor(rng() * 7) + 2; // 2..8
      var tB = Math.floor(rng() * tA); // 0..tA-1
      var oB = Math.floor(rng() * oA) + 1; // 1..oA (받아내림 없음!)
      a = tA * 10 + oA;
      b = tB * 10 + oB;
      ans = a - b;
      op = "-";
      hint = "낱개(" + oA + "-" + oB + ")를 먼저 빼고 10개씩 묶음을 빼 보세요!";
    }
    unit = "m5";
    qText = a + " " + op + " " + b + " = ?";
  } else {
    // Tier 9~10: 100 이하 심화 연산
    maxBound = 100;
    if (rng() < 0.55) {
      a = Math.floor(rng() * 75) + 12;
      b = Math.floor(rng() * (100 - a)) + 1;
      ans = a + b;
      op = "+";
    } else {
      a = Math.floor(rng() * 80) + 20;
      b = Math.floor(rng() * (a - 5)) + 3;
      ans = a - b;
      op = "-";
    }
    unit = "m_adv";
    qText = a + " " + op + " " + b + " = ?";
    hint = "일의 자리부터 차근차근 계산하고 10이 넘으면 십의 자리로 올려 주세요!";
  }

  ttsKo = a + (op === "+" ? " 더하기 " : " 빼기 ") + b + "는 얼마일까요?";

  var set = [String(ans)];
  var offsets = maxBound <= 9
    ? [-3, -2, -1, 1, 2, 3, 4, -4]
    : [-10, -4, -3, -2, -1, 1, 2, 3, 4, 10];

  var guard = 0;
  while (set.length < 4 && guard < 80) {
    guard += 1;
    var d = offsets[Math.floor(rng() * offsets.length)];
    var cand = ans + d;
    if (cand >= 0 && cand <= maxBound && cand !== ans && set.indexOf(String(cand)) === -1) {
      set.push(String(cand));
    }
  }
  var fallbackVal = 0;
  while (set.length < 4) {
    if (fallbackVal <= maxBound && set.indexOf(String(fallbackVal)) === -1) {
      set.push(String(fallbackVal));
    }
    fallbackVal += 1;
  }

  for (var i = set.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = set[i];
    set[i] = set[j];
    set[j] = tmp;
  }

  return {
    id: "math_dyn_" + tier + "_" + seed,
    seed: seed,
    tier: tier,
    subject: "math",
    category: "math",
    unit: unit,
    domain: "계산력",
    pokeType: "전기",
    question: qText,
    choices: set,
    answer: String(ans),
    hint: hint,
    ttsKo: ttsKo,
    ttsEn: ""
  };
};
