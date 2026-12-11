// 브라우저 스모크 테스트 (Playwright 필요: npm i -D playwright 또는 전역 설치)
// 앱을 실제로 열어 JS 오류가 없는지, 모든 고정 문제가 배틀 화면에 그려지는지, 배틀이 끝까지 가는지 본다.
//   node tests/smoke.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };

const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/index.html";

const browser = await chromium.launch();
const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("페이지 오류: " + e.message));
page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("콘솔 오류: " + m.text()); });
// 바깥 그림·글꼴 서버는 막는다 (네트워크 상태와 상관없이 같은 결과를 내도록)
await page.route((u) => !u.href.startsWith("http://127.0.0.1"), (route) => route.abort());

await page.goto(url, { waitUntil: "load" });
const failures = [];

for (const id of ["btn-open-level-title", "btn-level-home", "btn-open-progress-title", "btn-progress-home", "btn-open-pokedex-title", "btn-top-home", "btn-start-adventure"]) {
  const el = await page.$("#" + id);
  if (!el || !(await el.isVisible())) { failures.push("버튼이 안 보임: " + id); continue; }
  await el.click();
  await page.waitForTimeout(150);
}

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

const battles = await page.evaluate(async () => {
  const G = window.PokeQuizGame, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
  for (let i = 0; i < 6; i++) {
    G.startTestBattleWithPokemon(1 + i * 37, false); await sleep(200);
    let guard = 0;
    while (G.getBattle().stage === "quiz" && guard++ < 10) {
      const bt = G.getBattle();
      const idx = bt.currentChoiceList.findIndex((c) => String(c) === String(bt.currentAnswer));
      const btns = document.querySelectorAll("#choices-grid .choice-btn");
      if (idx < 0 || !btns[idx]) break; // 숫자 입력·따라 쓰기 문제는 건너뜀
      btns[idx].click(); await sleep(700);
    }
    await sleep(1500);
    out.push(G.getBattle().stage);
  }
  return out;
});

await browser.close();
server.close();
failures.push(...errors);
console.log("문제 그리기:", render.n, "개 / 배틀 결과:", battles.join(","));
if (failures.length) { console.log("스모크 실패\n- " + failures.slice(0, 30).join("\n- ")); process.exit(1); }
console.log("스모크 통과");
