/**
 * 登录 API Route
 * 验证管理员密码并设置会话 Cookie
 */

import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

// 管理员密码（从环境变量读取，默认值仅供开发使用）
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'

/**
 * 登录验证接口
 */
export async function POST(request: Request) {
  try {
    const { password } = await request.json()

    // 验证密码
    if (password === ADMIN_PASSWORD) {
      // 设置会话 Cookie（有效期 7 天）
      const cookieStore = await cookies()
      cookieStore.set('admin_session', 'authenticated', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 天
        path: '/',
      })

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ success: false, error: '密码错误' }, { status: 401 })
  } catch {
    return NextResponse.json({ success: false, error: '请求无效' }, { status: 400 })
  }
}