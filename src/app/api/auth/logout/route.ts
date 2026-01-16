/**
 * 登出 API Route
 * 清除会话 Cookie 和内存中的会话
 */

import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { destroySession } from '@/lib/auth/session-store'

/**
 * 登出接口
 */
export async function POST() {
  const cookieStore = await cookies()
  const session = cookieStore.get('admin_session')

  // 销毁内存中的会话
  if (session?.value) {
    destroySession(session.value)
  }

  // 清除 Cookie
  cookieStore.delete('admin_session')

  return NextResponse.json({ success: true })
}
