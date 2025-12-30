/**
 * 首页 - 复古杂志风格
 * 暖色调 + 衬线字体 + 优雅排版 + 纸质质感
 */
'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { BlogCard } from '@/components/BlogCard'
import { allPosts } from '.content-collections/generated'

// 过滤草稿并按日期排序
const posts = allPosts
  .filter((post) => !post.draft)
  .sort((a, b) => b.date.getTime() - a.date.getTime())

const featuredPosts = posts.slice(0, 3)

// 动画变体
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      delay: i * 0.08,
      ease: [0.25, 0.1, 0.25, 1]
    }
  })
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Hero Section - 复古杂志风格 */}
      <section className="relative border-b border-[var(--border)]">
        {/* 纸质纹理背景 */}
        <div className="absolute inset-0 opacity-30 mix-blend-multiply">
          <div className="h-full w-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIi8+CjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiNjY2MiIG9wYWNpdHk9IjAuMSIvPgo8L3N2Zz4=')]"></div>
        </div>

        <div className="relative mx-auto max-w-5xl px-6 py-16 sm:py-24 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
            className="space-y-8 text-center"
          >
            {/* 装饰性顶线 */}
            <div className="mx-auto flex items-center justify-center gap-4">
              <div className="h-px w-12 bg-amber-700/30 dark:bg-amber-500/30" />
              <span className="text-xs tracking-[0.3em] text-amber-800/60 dark:text-amber-500/60 uppercase">
                Personal Blog
              </span>
              <div className="h-px w-12 bg-amber-700/30 dark:bg-amber-500/30" />
            </div>

            {/* 主标题 - 衬线风格 */}
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-tight text-[var(--foreground)]">
              知识·
              <span className="text-amber-800 dark:text-amber-500">笔记</span>
              <span className="block text-lg sm:text-xl md:text-2xl mt-4 font-serif italic text-[var(--muted-foreground)] font-light">
                记录思考，整理知识
              </span>
            </h1>

            {/* 分隔装饰 */}
            <div className="mx-auto flex items-center justify-center gap-2">
              <span className="text-amber-700/40 dark:text-amber-600/40">✦</span>
              <div className="h-px w-16 bg-amber-700/20 dark:bg-amber-500/20" />
              <span className="text-amber-700/40 dark:text-amber-600/40">✦</span>
            </div>

            {/* 副标题 */}
            <p className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-[var(--muted-foreground)]">
              这里是我的个人知识花园，用 Markdown 记录学习轨迹。
              <br className="hidden sm:block" />
              立足 Obsidian 工作流，构建属于自己的第二大脑。
            </p>

            {/* 统计数据 - 复古风格 */}
            <div className="mx-auto flex flex-wrap items-center justify-center gap-6 sm:gap-12 pt-4">
              {[
                { value: posts.length, label: '篇文章' },
                { value: new Set(posts.flatMap(p => p.tags || [])).size, label: '个标签' },
                { value: new Set(posts.map(p => p.category || '未分类')).size, label: '个分类' }
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="font-serif text-3xl sm:text-4xl text-amber-900 dark:text-amber-400">
                    {stat.value}
                  </div>
                  <div className="text-xs tracking-widest uppercase text-[var(--muted-foreground)]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Latest Posts */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-6">
          {/* 区域标题 */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mb-10 flex items-end justify-between border-b border-[var(--border)] pb-4"
          >
            <div>
              <span className="text-xs tracking-[0.2em] text-amber-800/60 dark:text-amber-500/60 uppercase">
                Latest Writings
              </span>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl text-[var(--foreground)]">
                最新文章
              </h2>
            </div>
            <Link
              href="/blog"
              className="hidden sm:flex items-center gap-2 text-sm text-[var(--link)] hover:text-[var(--link-hover)] transition-colors group"
            >
              <span>查看全部</span>
              <svg
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </motion.div>

          {posts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="py-20 text-center"
            >
              <div className="text-5xl mb-4">📜</div>
              <p className="text-[var(--muted-foreground)] font-serif italic">
                暂无文章，在 <code className="not-italic text-sm bg-[var(--muted)] px-2 py-1 rounded">content/</code> 目录添加 Markdown 文件
              </p>
            </motion.div>
          ) : (
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {featuredPosts.map((post, index) => (
                <motion.div key={post._meta.path} variants={fadeInUp} custom={index}>
                  <BlogCard post={post} index={index} disableAnimation />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* 移动端查看全部 */}
          <div className="mt-8 text-center sm:hidden">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm text-[var(--link)] hover:text-[var(--link-hover)]"
            >
              查看全部文章 →
            </Link>
          </div>
        </div>
      </section>

      {/* Quote / 座右铭区域 */}
      <section className="border-t border-[var(--border)]">
        <div className="mx-auto max-w-4xl px-6 py-16 sm:py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div className="text-4xl text-amber-700/30 dark:text-amber-500/30 font-serif">
              "
            </div>
            <blockquote className="font-serif text-xl sm:text-2xl leading-relaxed text-[var(--foreground)] italic">
              知识不是被收集的，而是被创造的。
              <br />
              在连接中发现新的洞见。
            </blockquote>
            <div className="text-4xl text-amber-700/30 dark:text-amber-500/30 font-serif">
              "
            </div>
            <div className="flex items-center justify-center gap-4 pt-4">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 border-2 border-amber-800/20 dark:border-amber-500/20 px-6 py-2.5 text-sm font-medium text-[var(--foreground)] hover:border-amber-800/40 dark:hover:border-amber-500/40 transition-colors rounded"
              >
                浏览文章
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                了解更多 →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}