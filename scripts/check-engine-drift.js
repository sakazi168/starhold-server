`use strict`;
/*
 * 校验 src/engine.js 与 web/index.html 内嵌的 LocalEngine 是否逐字节一致。
 *
 * 背景：服务端规则与客户端规则必须来自同一份源码。
 * src/engine.js 由 scripts/extract-engine.js 自动生成，正常流程下不会漂移；
 * 但一旦有人手工改了其中一边（而没跑同步脚本），对局规则就会在客户端与服务端
 * 出现分歧（"我这边是 6% 扣血，你那边是 3%"）。这个脚本把漂移挡在 CI 上。
 *
 * 用法：node scripts/check-engine-drift.js
 */
const fs = require("fs");
const path = require("path");
const { extract } = require("./extract-engine.js");

const clientPath = path.resolve(__dirname, "../web/index.html");
const enginePath = path.resolve(__dirname, "../src/engine.js");

function bodyOfEngineModule(text) {
  const start = text.indexOf("const LocalEngine = (() => {");
  if (start < 0) throw new Error("src/engine.js 中未找到 LocalEngine 起始标记");
  const end = text.indexOf("})();", start);
  if (end < 0) throw new Error("src/engine.js 中未找到 LocalEngine 结束标记");
  return text.slice(start, end + "})();".length);
}

function main() {
  const fromClient = extract(fs.readFileSync(clientPath, "utf8"));
  const fromEngine = bodyOfEngineModule(fs.readFileSync(enginePath, "utf8"));
  if (fromClient === fromEngine) {
    console.log("✅ 引擎无漂移：src/engine.js 与 web/index.html 内嵌 LocalEngine 完全一致（" + fromEngine.split("\n").length + " 行）");
    return;
  }
  const a = fromEngine.split("\n");
  const b = fromClient.split("\n");
  let line = 0;
  while (line < a.length && line < b.length && a[line] === b[line]) line++;
  console.error("❌ 引擎已漂移：src/engine.js 与 web/index.html 内嵌 LocalEngine 不一致");
  console.error("   第 " + (line + 1) + " 行起不同");
  console.error("   src/engine.js : " + (a[line] ?? "(文件结束)"));
  console.error("   web/index.html: " + (b[line] ?? "(文件结束)"));
  console.error("   修复方式：node scripts/sync-client.js（会同时同步 web/index.html 并重抽 src/engine.js）");
  process.exit(1);
}

if (require.main === module) main();

module.exports = { bodyOfEngineModule };
