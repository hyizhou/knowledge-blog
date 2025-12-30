/**
 * 验证会话 API Route
 * 检查用户是否已登录
 */

import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

/**
 * 验证会话接口
 */
export async function GET() {
  const cookieStore = await cookies()
  const session = cookieStore.get('admin_session')

  if (session?.value === 'authenticated') {
    return NextResponse.json({ authenticated: true })
  }

  return NextResponse.json({ authenticated: false }, { status: 401 })
}