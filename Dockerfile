FROM node:22-bookworm-slim
WORKDIR /app

# 只装生产依赖；ws 已随包附带，这里仍按标准流程装一次以兼容后续改动
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src
COPY scripts ./scripts
COPY web ./web

# 战绩目录（托管平台请挂持久盘到该路径，否则重建会丢历史）
RUN mkdir -p /app/data && chmod 777 /app/data
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DATA_DIR=/app/data

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
