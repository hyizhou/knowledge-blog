/**
 * 后台管理 API - 统计数据
 * 获取文章数、目录数、标签数等统计信息
 */

import { NextResponse } from 'next/server'
import { allPosts } from '.content-collections/generated'

export async function GET() {
  try {
    const totalPosts = allPosts.length
    const publishedPosts = allPosts.filter((p) => !p.draft).length
    const draftPosts = allPosts.filter((p) => p.draft).length

    // 获取目录数
    const directories = new Set<string>()
    for (const post of allPosts) {
      const parts = post._meta.path.split('/')
      if (parts.length > 1) {
        directories.add(parts[0])
      }
    }

    // 获取所有标签
    const allTags = new Set<string>()
    for (const post of allPosts) {
      post.tags?.forEach((tag) => allTags.add(tag))
    }

    return NextResponse.json({
      totalPosts,
      publishedPosts,
      draftPosts,
      totalDirectories: directories.size,
      totalTags: allTags.size,
    })
  } catch (error) {
    console.error('获取统计数据失败:', error)
    return NextResponse.json({ error: '获取统计数据失败' }, { status: 500 })
  }
}
