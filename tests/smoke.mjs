// 브라우저 스모크 테스트 (Playwright 필요)
// 앱을 실제로 열어 여러 화면·창·배틀 상황을 직접 눌러 보고, JS 오류가 하나라도 나면 실패한다.
//   node tests/smoke.mjs              기본 검사
//   node tests/smoke.mjs --coverage   js/ 함수 가운데 실제로 실행된 비율도 보여 줌
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg" };
const wantCoverage = process.argv.includes("--coverage");

const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/index.html";

const browser = await chromium.launch();
const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("페이지 오류: " + e.message + " | " + String(e.stack || "").split("\n")[1]));
page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("콘솔 오류: " + m.text()); });
page.on("dialog", (d) => d.dismiss());
// 바깥 그림·글꼴 서버는 막는다 (네트워크 상태와 상관없이 같은 결과를 내도록)
await page.route((u) => !u.href.startsWith("http://127.0.0.1"), (route) => route.abort());

if (wantCoverage) await page.coverage.startJSCoverage({ resetOnNavigation: false });
await page.goto(url, { waitUntil: "load" });
const failures = [];
const step = async (name, fn) => {
  const before = errors.length;
  try { await fn(); } catch (e) { failures.push(name + ": " + e.message.split("\n")[0]); }
  if (errors.length > before) failures.push(name + " 중 오류 " + (errors.length - before) + "건");
};
const S = () => page.evaluate(() => window.PokeQuizGame.getState().screen);
const click = async (id) => { const el = await page.$("#" + id); if (el && (await el.isVisible())) { await el.click(); await page.waitForTimeout(150); return true; } return false; };
// 열린 창을 모두 닫는다
const closeModals = () => page.evaluate(() => {
  document.querySelectorAll("[id^=btn-close-]").forEach((b) => { if (b.offsetParent) b.click(); });
});
// 한 화면에서 보이는 버튼을 하나씩 눌러 본다 (지우기·화면 이동 버튼은 뺌)
const SKIP = /reset|delete|import|install|download|pause|start-adventure|top-home|level-home|progress-home|to-progress|to-level|open-level|open-progress|open-pokedex|top-pokedex|top-region|empty-go|spawn-review|battle-finish|trace-exit|toggle-flee/;
async function crawl(screenName, enter) {
  await enter();
  const ids = await page.evaluate(() => [...document.querySelectorAll(".screen.active button[id], #main-top-bar button[id]")].filter((b) => b.offsetParent).map((b) => b.id));
  for (const id of ids) {
    if (SKIP.test(id)) continue;
    await step(screenName + " 버튼 " + id, async () => {
      if ((await S()) !== screenName) await enter();
      await click(id);
      await closeModals();
    });
  }
}

await step("화면 이동", async () => {
  for (const [id, want] of [["btn-open-level-title", "level"], ["btn-level-home", "title"], ["btn-open-progress-title", "progress"], ["btn-progress-home", "title"], ["btn-open-pokedex-title", "pokedex"], ["btn-top-home", "title"], ["btn-start-adventure", "region"]]) {
    if (!(await click(id))) throw new Error("버튼이 안 보임: " + id);
    const now = await S();
    if (now !== want) throw new Error(id + " 뒤 화면이 " + now + " (기대 " + want + ")");
  }
});

const home = async () => { await page.evaluate(() => { const b = document.getElementById("btn-top-home"); if (b) b.click(); }); await page.waitForTimeout(150); };
await crawl("title", home);
await crawl("level", async () => { await home(); await click("btn-open-level-title"); });
await crawl("progress", async () => { await home(); await click("btn-open-progress-title"); });
await crawl("pokedex", async () => { await home(); await click("btn-open-pokedex-title"); });

await step("필드 걷기·볼 생성", async () => {
  await home(); await click("btn-start-adventure");
  const reg = await page.$("#screen-region .region-card, #screen-region [data-region]");
  if (reg) await reg.click();
  await page.waitForTimeout(300);
  if ((await S()) !== "field") throw new Error("필드로 가지 못함");
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(300); await page.keyboard.up("ArrowRight");
  const ok = await page.evaluate(() => !!window.PokeQuizGame.spawnGoldenBallOnField() && !!window.PokeQuizGame.spawnReviewBallOnField());
  if (!ok) throw new Error("볼을 만들지 못함");
  const box = await page.$("canvas"); if (box) { const b = await box.boundingBox(); await page.mouse.click(b.x + b.width / 3, b.y + b.height / 2); }
  await page.waitForTimeout(800);
});

const render = await page.evaluate(() => {
  const G = window.PokeQuizGame; G.startTestBattleWithPokemon(25, false);
  const bad = []; let n = 0;
  for (const k of Object.keys(window.QUIZ_BANK)) for (const q of window.QUIZ_BANK[k]) {
    n++;
    try {
      const bq = G.loadCustomBattleQuiz(q);
      if (!bq) bad.push(q.id + " 문제를 만들지 못함");
      else if (!q.format || q.format === "choice") {
        if (!q.choices.includes(q.answer)) bad.push(q.id + " 정답이 보기에 없음");
        if (new Set(q.choices).size !== q.choices.length) bad.push(q.id + " 보기 중복");
      }
    } catch (e) { bad.push(q.id + " 오류 " + e.message); }
  }
  return { n, bad };
});
failures.push(...render.bad);

// 배틀: 정답 완주 / 오답 섞기 / 도망 / 포획 실패
const battles = await page.evaluate(async () => {
  const G = window.PokeQuizGame, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
  const pick = (right) => { const bt = G.getBattle(); const btns = document.querySelectorAll("#choices-grid .choice-btn");
    const i = bt.currentChoiceList.findIndex((c, k) => (String(c) === String(bt.currentAnswer)) === right && !bt.disabledIndices.includes(k));
    if (i < 0 || !btns[i]) return false; btns[i].click(); return true; };
  const play = async (wrongFirst) => { let g = 0; while (G.getBattle().stage === "quiz" && g++ < 12) { if (wrongFirst) { pick(false); await sleep(120); } if (G.getBattle().stage !== "quiz") break; if (!pick(true)) break; await sleep(700); } await sleep(1500); return G.getBattle().stage; };
  G.setFleePenaltyOn(false);
  for (let i = 0; i < 4; i++) { G.startTestBattleWithPokemon(1 + i * 37, false); await sleep(200); out.push("정답:" + await play(false)); }
  G.startTestBattleWithPokemon(150, true); await sleep(200); out.push("오답섞기·이로치:" + await play(true));
  G.setForceNextCatchRoll(false); G.startTestBattleWithPokemon(10, false); await sleep(200); out.push("포획실패:" + await play(true));
  G.setFleePenaltyOn(true); G.startTestBattleWithPokemon(7, false); await sleep(200);
  for (let k = 0; k < 3; k++) { pick(false); await sleep(150); } await sleep(700); out.push("도망:" + G.getBattle().stage);
  G.setFleePenaltyOn(false);
  document.getElementById("btn-battle-finish").click(); await sleep(300);
  return out;
});

// 특수 입력기: 숫자판·한글 조립·한자 따라 쓰기
const inputs = await page.evaluate(async () => {
  const G = window.PokeQuizGame, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
  for (const t of ["numpad", "hangul_assemble", "hanja_trace"]) {
    G.forceInputTypeNext(t); G.startTestBattleWithPokemon(25, false); await sleep(400);
    const q = G.getBattle().quizzes[0];
    out.push(t + ":" + (q && (q.inputType || "choice")));
    const anyBtn = document.querySelector("#battle-quiz-panel button:not([disabled])"); if (anyBtn) { anyBtn.click(); await sleep(200); }
  }
  return out;
});

// 도감 창·진화·파트너·저장 창·루틴·오프라인 창
await step("도감 창과 진화", async () => {
  await page.evaluate(() => { const G = window.PokeQuizGame; G.grantEvoItems(99, 9); G.startTestBattleWithPokemon(1, false); });
  await page.evaluate(async () => { const G = window.PokeQuizGame, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    G.setForceNextCatchRoll(true); let g = 0;
    while (G.getBattle().stage === "quiz" && g++ < 10) { const bt = G.getBattle(); const i = bt.currentChoiceList.findIndex((c) => String(c) === String(bt.currentAnswer)); const b = document.querySelectorAll("#choices-grid .choice-btn")[i]; if (!b) break; b.click(); await sleep(700); }
    await sleep(1500); G.openDexForPokemon(1); await sleep(400); });
  const evoBtn = await page.$("#modal-evo-actions button:not([disabled])");
  if (evoBtn) { await evoBtn.click(); await page.waitForTimeout(1200); }
  for (const id of ["btn-modal-toggle-shiny", "btn-modal-set-partner", "btn-modal-speak-flavor"]) await click(id);
  await closeModals();
});
await step("창 열고 닫기", async () => {
  await page.evaluate(() => { const G = window.PokeQuizGame; G.openRoutineModal(); });
  await closeModals();
  await page.evaluate(() => { window.PokeQuizGame.openOfflinePackModal(); }); await closeModals();
  await page.evaluate(() => { window.PokeQuizGame.openPartnerSelectModal(); }); await page.waitForTimeout(200);
  const card = await page.$("#partner-select-modal button:not([id])"); if (card) await card.click();
  await closeModals();
  await page.evaluate(() => { window.PokeQuizGame.openSaveManageModal(); }); await page.waitForTimeout(200);
  const dl = page.waitForEvent("download", { timeout: 3000 }).catch(() => null);
  await click("btn-save-export-file"); await dl;
  await click("btn-save-now-device");
  await closeModals();
});
await step("배경 음악", async () => {
  const cur = () => page.evaluate(() => window.PokeBGM && window.PokeBGM.currentName());
  const waitFor = async (want, what) => {
    for (let i = 0; i < 40; i++) { if ((await cur()) === want) return; await page.waitForTimeout(100); }
    throw new Error(what + ": 곡이 " + (await cur()) + " (기대 " + want + ")");
  };
  await home(); await page.mouse.click(5, 5);
  await waitFor("title", "타이틀");
  await page.evaluate(() => { const G = window.PokeQuizGame; G.getState().regionId = "desert"; });
  await click("btn-start-adventure");
  const reg = await page.$('#screen-region [data-region="desert"]'); if (reg) await reg.click();
  await waitFor("field_desert", "사막 필드");
  await page.evaluate(() => window.PokeQuizGame.startTestBattleWithPokemon(25, false, "sea"));
  await waitFor("battle_sea", "바다 배틀");
  await click("btn-sound-toggle");
  await waitFor(null, "소리 끔");
  await click("btn-sound-toggle");
  await waitFor("battle_sea", "소리 다시 켬");
  await home();
});
let coverageLine = "";
if (wantCoverage) {
  const cov = await page.coverage.stopJSCoverage();
  const all = new Set(), ran = new Set();
  for (const c of cov) {
    if (!/\/js\/(?!audio)[a-z_]+\.js$/.test(c.url)) continue;
    for (const f of c.functions) { if (!f.functionName) continue; all.add(f.functionName); if (f.ranges[0].count > 0) ran.add(f.functionName); }
  }
  coverageLine = " / js 이름 있는 함수 실행 " + ran.size + "/" + all.size;
  fs.writeFileSync(path.join(root, "tests", ".coverage-missed.txt"), [...all].filter((n) => !ran.has(n)).sort().join("\n") + "\n");
}
await step("저장 다시 읽기", async () => {
  await page.reload({ waitUntil: "load" });
  const n = await page.evaluate(() => Object.keys(window.PokeQuizGame.getState().caught || {}).length);
  if (n < 1) throw new Error("새로고침 뒤 잡은 포켓몬이 사라짐");
});

await browser.close();
server.close();
failures.push(...errors);
console.log("문제 그리기:", render.n, "개 / 배틀:", battles.join(", "), "/ 입력기:", inputs.join(", ") + coverageLine);
const bad = battles.filter((b) => !/(result)$/.test(b));
if (bad.length) failures.push("배틀이 결과까지 가지 못함: " + bad.join(", "));
if (failures.length) { console.log("스모크 실패\n- " + failures.slice(0, 40).join("\n- ")); process.exit(1); }
console.log("스모크 통과");
