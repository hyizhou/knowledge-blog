import { defineCollection, defineConfig } from '@content-collections/core'
import { z } from 'zod'

const posts = defineCollection({
  name: 'posts',
  directory: 'content/blog',
  include: '**/*.md',
  schema: z.object({
    content: z.string(), // Markdown 内容
    title: z.string().optional(),
    date: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    category: z.string().optional(),
    cover: z.string().optional(),
    description: z.string().optional(),
    math: z.boolean().default(false),
    icon: z.string().optional(),
  }),
  transform: async (document, context) => {
    // 提取文中的双向链接
    const wikiLinkRegex = /\[\[([^\]|]+)(\|([^\]]+))?\]\]/g
    const outboundLinks: string[] = []
    let match

    while ((match = wikiLinkRegex.exec(document.content)) !== null) {
      outboundLinks.push(match[1])
    }

    // 默认标题和日期
    const title = document.title || context._meta.fileName.replace(/\.md$/, '')
    const date = document.date || new Date()

    // 计算阅读时长（中文约 450 字/分钟，英文约 200 词/分钟）
    const plainText = document.content
      .replace(/```[\s\S]*?```/g, '') // 移除代码块
      .replace(/\[[^\]]+\]\([^)]+\)/g, '') // 移除 Markdown 链接
      .replace(/[#*`~_\[\]]/g, '') // 移除 Markdown 符号
      .replace(/\s+/g, ' ') // 合并空白字符
    const chineseChars = (plainText.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishWords = plainText
      .replace(/[\u4e00-\u9fa5]/g, '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0).length
    const readingMinutes = Math.ceil(chineseChars / 450 + englishWords / 200)

    return {
      ...document,
      title,
      date,
      outboundLinks,
      readingTime: Math.max(1, readingMinutes), // 至少 1 分钟
    }
  },
})

export default defineConfig({
  collections: [posts],
})
