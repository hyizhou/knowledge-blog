/**
 * 关于页面 - 个人介绍与社交链接
 */
import Link from 'next/link'

export const metadata = {
  title: '关于 | 知识博客',
  description: '关于本站与博主',
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] py-12">
      <div className="mx-auto max-w-3xl px-4">
        {/* 面包屑 */}
        <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <Link href="/" className="hover:text-[var(--link)] transition-colors">首页</Link>
          <span>/</span>
          <span className="text-[var(--foreground)]">关于</span>
        </nav>

        {/* 主内容 */}
        <article className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm">
          {/* 头像与标题 */}
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-4xl text-white">
              👨‍💻
            </div>
            <h1 className="mb-2 text-3xl font-semibold text-[var(--foreground)]">
              关于本站
            </h1>
            <p className="text-[var(--muted-foreground)]">
              一个基于 Obsidian 工作流的知识管理与分享平台
            </p>
          </div>

          {/* 介绍内容 */}
          <section className="prose prose-slate dark:prose-invert max-w-none mb-8">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">📖 站点介绍</h2>
            <p className="text-[var(--muted-foreground)] leading-relaxed">
              这是一个基于 Next.js 构建的个人知识博客，旨在通过现代 Web 技术将 Obsidian 笔记库转化为可访问的静态网站。
              系统完整支持 Markdown 标准语法及 Obsidian 扩展语法（双向链接、嵌入、标注框等），
              让知识笔记既能保持本地管理的灵活性，又能优雅地分享给他人。
            </p>

            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">🛠 技术栈</h2>
            <ul className="list-inside list-disc text-[var(--muted-foreground)] space-y-1">
              <li>Next.js 15+ (App Router)</li>
              <li>TypeScript</li>
              <li>Tailwind CSS</li>
              <li>content-collections (构建时内容生成)</li>
              <li>Unified (Remark + Rehype) Markdown 解析</li>
            </ul>

            <h2 className="mt-6 text-xl font-semibold text-[var(--foreground)]">🔗 社交链接</h2>
          </section>

          {/* 社交链接卡片 */}
          <section className="grid gap-4 sm:grid-cols-2">
            <SocialCard
              href="https://github.com"
              icon={<GitHubIcon />}
              title="GitHub"
              description="查看我的开源项目"
            />
            <SocialCard
              href="mailto:hello@example.com"
              icon={<EmailIcon />}
              title="Email"
              description="hello@example.com"
            />
            <SocialCard
              href="/rss.xml"
              icon={<RssIcon />}
              title="RSS 订阅"
              description="订阅本站更新"
            />
            <SocialCard
              href="/blog"
              icon={<BlogIcon />}
              title="文章归档"
              description="浏览所有文章"
            />
          </section>
        </article>
      </div>
    </div>
  )
}

// 社交链接卡片组件
function SocialCard({
  href,
  icon,
  title,
  description,
}: {
  href: string
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 transition-all hover:border-[var(--link)] hover:shadow-md"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--muted)] text-xl transition-colors group-hover:bg-[var(--accent)]">
        {icon}
      </div>
      <div>
        <h3 className="font-medium text-[var(--foreground)]">{title}</h3>
        <p className="text-sm text-[var(--muted-foreground)]">{description}</p>
      </div>
    </a>
  )
}

// 图标组件
function GitHubIcon() {
  return (
    <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
      <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
    </svg>
  )
}

function EmailIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  )
}

function RssIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M4 11a9 9 0 0 1 9 9" />
      <path d="M4 4a16 16 0 0 1 16 16" />
      <circle cx="5" cy="19" r="1" />
    </svg>
  )
}

function BlogIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
    </svg>
  )
}
