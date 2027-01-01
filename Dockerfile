# 官方 Node 22 镜像
FROM node:22-bookworm-slim
WORKDIR /app

# 只装生产依赖；ws 已随包附带，这里仍按标准流程装一次以兼容后续改动
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src
COPY scripts ./scripts
COPY web ./web
COPY test ./test

# 构建期卡口：引擎漂移校验 + 11 场景行为快照 + 21 条覆盖度断言 + 32 条特色数值探针，不通过则不发布镜像
RUN npm run verify

# 战绩目录（托管平台请挂持久盘到该路径，否则重建会丢历史）
RUN mkdir -p /app/data && chmod 777 /app/data
# 不写死 PORT：托管平台（Zeabur 等）会注入自己的 PORT，服务端按 $PORT 监听；
# 未注入时回落到 8787，与下面的 EXPOSE 一致
ENV NODE_ENV=production HOST=0.0.0.0 DATA_DIR=/app/data

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
