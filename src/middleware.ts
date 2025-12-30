/**
 * Next.js 中间件
 *
 * 注意: Edge Runtime 不支持 SQLite，无法在 middleware 中读取 IP 黑名单
 * 真正的 IP 拦截建议在 Nginx/反向代理层实现
 */

import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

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

    if (!session || session.value !== 'authenticated') {
      // 未登录，重定向到登录页
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      return NextResponse.redirect(url)
    }
  }

  // 排除 API 路由（API 内部自行鉴权）
  if (pathname.startsWith('/api/admin')) {
    const session = request.cookies.get('admin_session')

    if (!session || session.value !== 'authenticated') {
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
