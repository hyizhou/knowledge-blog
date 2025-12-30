/**
 * 上传历史记录 API
 * GET /api/admin/upload-history - 获取上传历史（按批次分组）
 * GET /api/admin/upload-history?batchId=xxx - 获取单个批次的详情
 */

import { NextRequest, NextResponse } from 'next/server'
import { getUploadHistory, getUploadBatch } from '@/lib/db/queries'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const batchId = searchParams.get('batchId')

    if (batchId) {
      // 获取单个批次详情
      const batch = getUploadBatch(batchId)
      if (!batch) {
        return NextResponse.json({ error: '批次不存在' }, { status: 404 })
      }
      return NextResponse.json({ batch })
    }

    // 获取历史批次列表
    const limit = parseInt(searchParams.get('limit') || '20')
    const history = getUploadHistory(limit)

    return NextResponse.json({ history })
  } catch (error) {
    console.error('获取上传历史失败:', error)
    return NextResponse.json(
      { error: '获取上传历史失败' },
      { status: 500 }
    )
  }
}

// 使用 Node.js 运行时 (SQLite 需要 fs 模块)
export const runtime = 'nodejs'
