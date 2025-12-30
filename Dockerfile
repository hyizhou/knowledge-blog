
# Dockerfile for 博客系统
# 多阶段构建，优化镜像大小


# 基础镜像 - 依赖安装阶段
FROM node:20-alpine AS base
# 安装 Python 和构建工具（better-sqlite3 需要）
RUN apk add --no-cache python3 make g++
WORKDIR /app

# 依赖安装阶段（利用 Docker 缓存）
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 构建阶段
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# 禁用遥测，设置构建输出目录
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_OUTPUT=standalone
RUN npm run build

# 运行阶段
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# 创建非 root 用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

WORKDIR /app

# 只复制必要文件
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# 复制 content 目录（Markdown 文件）
COPY --from=builder /app/content ./content

# 设置权限
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# 启动应用
CMD ["node", "server.js"]