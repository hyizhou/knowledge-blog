/**
 * 内存会话存储
 * 用于管理管理员登录会话，避免使用固定 Cookie 值
 *
 * 注意：由于 Next.js 中间件运行在 Edge Runtime，无法直接访问 Node.js 内存
 * 因此中间件使用 verify API 端点来验证会话
 */

import { randomBytes } from 'crypto'

// 会话数据接口
export interface SessionData {
  token: string
  expiresAt: number
  createdAt: number
}

// 内存存储（单例 Map）
const sessions = new Map<string, SessionData>()

// 会话有效期（与 Cookie maxAge 一致）：7 天
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 * 1000 // 7 天（毫秒）

/**
 * 清理过期会话
 */
function cleanupExpiredSessions(): void {
  const now = Date.now()
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt < now) {
      sessions.delete(token)
    }
  }
}

/**
 * 创建新会话
 * @returns 会话 Token
 */
export function createSession(): string {
  // 定期清理过期会话
  if (sessions.size > 1000) {
    cleanupExpiredSessions()
  }

  // 生成随机 Token（32 字节 = 64 个十六进制字符）
  const token = randomBytes(32).toString('hex')
  const now = Date.now()

  const sessionData: SessionData = {
    token,
    expiresAt: now + SESSION_MAX_AGE,
    createdAt: now,
  }

  sessions.set(token, sessionData)
  return token
}

/**
 * 验证会话是否有效
 * @param token 会话 Token
 * @returns 是否有效
 */
export function verifySession(token: string): boolean {
  if (!token) return false

  const session = sessions.get(token)

  if (!session) return false

  // 检查是否过期
  if (session.expiresAt < Date.now()) {
    sessions.delete(token)
    return false
  }

  return true
}

/**
 * 销毁会话（登出）
 * @param token 会话 Token
 */
export function destroySession(token: string): void {
  sessions.delete(token)
}

/**
 * 获取当前活跃会话数
 */
export function getActiveSessionCount(): number {
  cleanupExpiredSessions()
  return sessions.size
}

/**
 * 获取所有会话（仅用于调试）
 */
export function getAllSessions(): Map<string, SessionData> {
  return sessions
}
