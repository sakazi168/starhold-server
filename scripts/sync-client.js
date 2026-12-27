"use strict";
/*
 * 把工作区里的客户端 index.html 同步到 server/web/，并重新抽取引擎。
 * 用法：node scripts/sync-client.js
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const source = path.resolve(__dirname, "../../attachments/90c44886c3b1c19e/index.html");
const webDir = path.resolve(__dirname, "../web");
const target = path.join(webDir, "index.html");

fs.mkdirSync(webDir, { recursive: true });
fs.copyFileSync(source, target);
console.log("客户端已同步：" + target + "（" + fs.statSync(target).size + " 字节）");

execFileSync(process.execPath, [path.resolve(__dirname, "extract-engine.js"), source], { stdio: "inherit" });
