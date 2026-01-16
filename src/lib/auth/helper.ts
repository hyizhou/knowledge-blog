/**
 * 认证辅助函数
 * 供管理后台 API 路由使用
 */

import { cookies } from 'next/headers'
import { verifySession } from './session-store'

/**
 * 验证管理员身份
 * 在 API 路由中调用此函数来验证请求是否已登录
 * @returns 是否已认证
 */
export async function isAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies()
    const session = cookieStore.get('admin_session')

    if (!session?.value) return false

    return verifySession(session.value)
  } catch {
    return false
  }
}

/**
 * 验证管理员身份，未认证时返回错误响应
 * 在 API 路由开头调用此函数
 * @returns 如果未认证返回 NextResponse，否则返回 null
 */
export async function requireAuth(): Promise<ReturnType<typeof import('next/server').NextResponse.json> | null> {
  const authenticated = await isAuthenticated()

  if (!authenticated) {
    const { NextResponse } = await import('next/server')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return null
}
