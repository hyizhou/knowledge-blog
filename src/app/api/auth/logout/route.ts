/**
 * 登出 API Route
 * 清除会话 Cookie
 */

import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

/**
 * 登出接口
 */
export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete('admin_session')

  return NextResponse.json({ success: true })
}