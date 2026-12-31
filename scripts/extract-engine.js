"use strict";
/*
 * 从客户端 index.html 中抽取 LocalEngine，生成服务端可 require 的 CommonJS 模块。
 * 目的：服务端规则与客户端规则来自同一份源码，永不漂移。
 * 用法：node scripts/extract-engine.js [客户端index.html路径]
 */
const fs = require("fs");
const path = require("path");

const START = "const LocalEngine = (() => {";
const END = "})();";

function extract(source) {
  const start = source.indexOf(START);
  if (start < 0) throw new Error("未找到 LocalEngine 起始标记");
  const end = source.indexOf(END, start);
  if (end < 0) throw new Error("未找到 LocalEngine 结束标记");
  const body = source.slice(start, end + END.length);
  const after = source.slice(end + END.length, end + END.length + 400);
  if (!/^\s*\n\s*const\s*\{[^}]*\}\s*=\s*LocalEngine;/.test(after)) {
    throw new Error("LocalEngine 之后的解构语句与预期不符，已中止抽取");
  }
  return body;
}

module.exports = { extract };

function main() {
  const target = process.argv[2] || path.resolve(__dirname, "../../attachments/90c44886c3b1c19e/index.html");
  const out = path.resolve(__dirname, "../src/engine.js");
  const source = fs.readFileSync(target, "utf8");
  const body = extract(source);
  const header = [
    '"use strict";',
    "/* 本文件由 scripts/extract-engine.js 从客户端 index.html 自动生成，请勿手工修改。 */",
    "/* 源文件：" + target.replace(/\\/g, "/") + " */",
    ""
  ].join("\n");
  const footer = "\nmodule.exports = { LocalEngine };\n";
  fs.writeFileSync(out, header + body + footer, "utf8");
  const lines = body.split("\n").length;
  console.log("已生成 " + out + "（" + lines + " 行，取自 " + path.basename(target) + "）");
}

if (require.main === module) main();
