'use client'

import Link from 'next/link'
import Image from 'next/image'
import { formatDate } from '@/lib/utils'
import type { Post } from '.content-collections/generated'
import { motion } from 'framer-motion'

interface BlogCardProps {
  post: Post
  index?: number
  disableAnimation?: boolean
}

// 规范化路径函数：将反斜杠转换为正斜杠
function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

export function BlogCard({ post, index = 0, disableAnimation = false }: BlogCardProps) {
  const slugPath = normalizePath(post._meta.path)

  const Article = motion.article
  const MotionH2 = motion.h2

  const cardProps = disableAnimation
    ? { whileHover: { y: -4 } }
    : {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3, delay: index * 0.05 },
        whileHover: { y: -4 }
      }

  return (
    <Article
      {...cardProps}
      className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-sm transition-shadow hover:shadow-lg"
    >
      {post.cover && (
        <Link href={`/blog/${slugPath}`} className="relative aspect-video overflow-hidden">
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.3 }}
            className="w-full h-full"
          >
            <Image
              src={post.cover}
              alt={post.title}
              fill
              className="object-cover"
            />
          </motion.div>
        </Link>
      )}

      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <time dateTime={post.date.toISOString()}>{formatDate(post.date)}</time>
          {post.category && (
            <>
              <span>·</span>
              <span>{post.category}</span>
            </>
          )}
          {post.readingTime && (
            <>
              <span>·</span>
              <span>{post.readingTime} 分钟阅读</span>
            </>
          )}
        </div>

        <Link href={`/blog/${slugPath}`}>
          <motion.h2
            className="mb-3 text-xl font-semibold text-[var(--foreground)] transition-colors group-hover:text-[var(--link)]"
            whileHover={{ x: 4 }}
            transition={{ duration: 0.2 }}
          >
            {post.title}
          </motion.h2>
        </Link>

        {post.description && (
          <p className="mb-4 flex-1 text-[var(--muted-foreground)] line-clamp-2">
            {post.description}
          </p>
        )}

        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag, tagIndex) => (
              <motion.span
                key={tag}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: index * 0.05 + tagIndex * 0.03 }}
                className="rounded-full bg-[var(--muted)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)]"
              >
                #{tag}
              </motion.span>
            ))}
          </div>
        )}
      </div>
    </Article>
  )
}
