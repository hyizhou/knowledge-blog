/**
 * 反向链接 API
 * GET /api/backlinks?slug=xxx - 获取文章的反向链接
 */

import { NextRequest, NextResponse } from 'next/server'
import { getBacklinks } from '@/lib/db/queries'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')

    if (!slug) {
      return NextResponse.json({ error: '缺少 slug 参数' }, { status: 400 })
    }

    const backlinks = getBacklinks(slug)
    return NextResponse.json({ backlinks })
  } catch (error) {
    console.error('获取反向链接失败:', error)
    return NextResponse.json(
      { error: '获取反向链接失败' },
      { status: 500 }
    )
  }
}

// 使用 Node.js 运行时 (SQLite 需要 fs 模块)
export const runtime = 'nodejs'
