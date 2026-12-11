// 데이터 파일 스냅샷 테스트 (브라우저 없이 Node로 실행)
// index.html 에 적힌 순서대로 data/*.js 를 읽은 뒤, 전역값 전체와 수학 생성기 결과를 기록해 기준과 비교한다.
//   node tests/snapshot.mjs           → 기준(tests/snapshot-baseline.json)과 비교, 다르면 실패
//   node tests/snapshot.mjs --update  → 지금 상태를 새 기준으로 저장 (동작을 일부러 바꿨을 때만)
import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baselinePath = path.join(root, "tests", "snapshot-baseline.json");

function loadDataScripts() {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const files = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f.startsWith("data/"));
  const ctx = { console };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
  return { ctx, files };
}

// 함수는 원문으로, 나머지는 키 순서를 그대로 살려 문자열로 만든다
function serialize(v) {
  return JSON.stringify(v, (k, x) => (typeof x === "function" ? "[fn] " + x.toString() : x));
}
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);

function takeSnapshot() {
  const { ctx } = loadDataScripts();
  const out = { globals: {}, keyOrder: [], generators: {} };
  for (const k of Object.keys(ctx)) {
    if (k === "window" || k === "console") continue;
    out.keyOrder.push(k);
    out.globals[k] = hash(serialize(ctx[k]));
  }
  // 시드를 준 생성기는 늘 같은 결과를 내야 한다
  if (typeof ctx.generateDynamicMathQuestion === "function") {
    const rows = [];
    for (let tier = 1; tier <= 10; tier++) for (let seed = 1; seed <= 300; seed++) rows.push(ctx.generateDynamicMathQuestion(tier, seed));
    out.generators.generateDynamicMathQuestion = hash(serialize(rows));
  }
  if (typeof ctx.createSeededRng === "function") {
    const r = ctx.createSeededRng(42), seq = [];
    for (let i = 0; i < 1000; i++) seq.push(r());
    out.generators.createSeededRng = hash(serialize(seq));
  }
  return out;
}

const snap = takeSnapshot();
if (process.argv.includes("--update")) {
  fs.writeFileSync(baselinePath, JSON.stringify(snap, null, 2) + "\n");
  console.log("기준 저장:", Object.keys(snap.globals).length, "개 전역값");
  process.exit(0);
}
const base = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
const problems = [];
// 전역값이 생기는 순서는 동작과 무관하다(어느 코드도 window 의 키를 차례로 돌지 않음). 이름 모음만 같으면 된다.
const sortedKeys = (a) => a.slice().sort().join(",");
if (sortedKeys(base.keyOrder) !== sortedKeys(snap.keyOrder)) problems.push("전역값 이름이 다름\n  기준: " + sortedKeys(base.keyOrder) + "\n  지금: " + sortedKeys(snap.keyOrder));
for (const k of base.keyOrder) if (base.globals[k] !== snap.globals[k]) problems.push("내용이 다름: " + k);
for (const k of Object.keys(base.generators)) if (base.generators[k] !== snap.generators[k]) problems.push("생성기 결과가 다름: " + k);
if (problems.length) {
  console.log("스냅샷 실패\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("스냅샷 통과:", snap.keyOrder.length, "개 전역값, 생성기", Object.keys(snap.generators).length, "개 일치");
