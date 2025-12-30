/**
 * 后台管理 API - 文章列表
 * 获取所有文章列表（包括草稿）
 */

import { NextResponse } from 'next/server'
import { allPosts } from '.content-collections/generated'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit')
    const directory = searchParams.get('directory')
    const search = searchParams.get('search')

    let posts = [...allPosts].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )

    // 按目录筛选
    if (directory) {
      posts = posts.filter((post) => {
        const parts = post._meta.path.split('/')
        if (directory === 'root') {
          return parts.length === 1
        }
        return parts[0] === directory
      })
    }

    // 搜索
    if (search) {
      const keyword = search.toLowerCase()
      posts = posts.filter(
        (post) =>
          post.title.toLowerCase().includes(keyword) ||
          post._meta.path.toLowerCase().includes(keyword)
      )
    }

    // 限制数量
    if (limit) {
      posts = posts.slice(0, parseInt(limit))
    }

    return NextResponse.json({
      posts: posts.map((post) => ({
        slug: post._meta.path,
        title: post.title,
        date: post.date,
        draft: post.draft,
        category: post.category,
        tags: post.tags,
      })),
    })
  } catch (error) {
    console.error('获取文章列表失败:', error)
    return NextResponse.json({ error: '获取文章列表失败' }, { status: 500 })
  }
}
