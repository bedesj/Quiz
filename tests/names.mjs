// 이름 검사 (Node, acorn·eslint-scope 필요: tests 폴더에서 npm i)
// js/ 파일마다 그 안에서 찾을 수 없는 이름(전역)을 모아, 허용 목록에 없는 것이 있으면 실패한다.
// 파일을 나눌 때 다른 파일의 함수를 잇는 줄을 빠뜨리면, 그 기능을 누를 때에야 오류가 난다. 이 검사가 그것을 미리 잡는다.
//   node tests/names.mjs            검사
//   node tests/names.mjs --update   지금 상태로 허용 목록 저장 (새 브라우저 기능을 일부러 쓸 때만)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const require = createRequire(path.join(here, "package.json"));
const acorn = require("acorn"), escope = require("eslint-scope");
const listPath = path.join(here, "js-globals-allowlist.json");

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const files = [...html.matchAll(/<script[^>]*src="(js\/[^"]+)"/g)].map((m) => m[1]);
const used = {};
for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), "utf8");
  const ast = acorn.parse(src, { ecmaVersion: 2020, ranges: true });
  const sm = escope.analyze(ast, { ecmaVersion: 2020 });
  used[f] = [...new Set(sm.globalScope.through.map((r) => r.identifier.name))].sort();
}
const all = [...new Set(Object.values(used).flat())].sort();
if (process.argv.includes("--update")) {
  fs.writeFileSync(listPath, JSON.stringify(all, null, 1) + "\n");
  console.log("허용 목록 저장:", all.length, "개");
  process.exit(0);
}
const allow = new Set(JSON.parse(fs.readFileSync(listPath, "utf8")));
const bad = [];
for (const f of files) for (const n of used[f]) if (!allow.has(n)) bad.push(f + ": " + n);
if (bad.length) { console.log("이름 검사 실패 (어디에도 없는 이름)\n- " + bad.join("\n- ")); process.exit(1); }
console.log("이름 검사 통과:", files.length, "개 파일");
