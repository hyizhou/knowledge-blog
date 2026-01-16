/**
 * Next.js 中间件
 *
 * 注意: Edge Runtime 不支持访问 Node.js 内存存储
 * 中间件进行格式验证，API 端点进行完整的 Token 验证
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Token 格式：64 位十六进制字符串（32 字节）
const TOKEN_FORMAT = /^[a-f0-9]{64}$/

/**
 * 验证 Token 格式（仅格式检查，不验证有效性）
 * 在 Edge Runtime 中无法访问 Node.js 内存存储
 */
function isValidTokenFormat(token: string): boolean {
  return TOKEN_FORMAT.test(token)
}

/**
 * 中间件主函数
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 后台路由鉴权
  if (pathname.startsWith('/admin')) {
    // 登录页面放行
    if (pathname === '/admin/login') {
      return NextResponse.next()
    }

    // 检查会话 Cookie
    const session = request.cookies.get('admin_session')

    if (!session || !isValidTokenFormat(session.value)) {
      // 未登录或 Token 格式无效，重定向到登录页
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      return NextResponse.redirect(url)
    }
  }

  // API 管理路由鉴权
  if (pathname.startsWith('/api/admin')) {
    const session = request.cookies.get('admin_session')

    if (!session || !isValidTokenFormat(session.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  return NextResponse.next()
}

/**
 * 中间件匹配配置
 */
export const config = {
  // 匹配所有路径，排除静态资源
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
