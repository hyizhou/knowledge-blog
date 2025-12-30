// 站点配置
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'
const SITE_NAME = '知识博客'
const AUTHOR = '知识博客'

import { BlogCard } from '@/components/BlogCard'
import { allPosts } from '.content-collections/generated'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { formatDate } from '@/lib/utils'
import { compileMarkdown, setEmbedData } from '@/lib/markdown'
import { Backlinks } from '@/components/Backlinks'
import { TableOfContents } from '@/components/TableOfContents'
import { ReadingProgressBar } from '@/components/ReadingProgressBar'
import { PostViews } from '@/components/PostViews'
import { extractTocFromHtml } from '@/lib/utils/toc'
import { normalizePath, getDirectoryMeta, getDirectoryPosts } from '@/lib/utils/directory'

// 初始化嵌入数据（所有已发布文章）
const embedData = allPosts
  .filter((p) => !p.draft)
  .map((p) => ({
    slug: normalizePath(p._meta.path),
    content: p.content,
    title: p.title,
  }))
setEmbedData(embedData)

// 生成静态参数
export async function generateStaticParams() {
  const params: { category: string }[] = []

  // 添加目录
  const categories = new Set<string>()
  for (const post of allPosts) {
    const path = normalizePath(post._meta.path)
    const parts = path.split('/')
    if (parts.length > 1) {
      categories.add(parts[0])
    }
  }
  categories.forEach((cat) => params.push({ category: cat }))

  // 添加根目录文章
  for (const post of allPosts) {
    const path = normalizePath(post._meta.path)
    if (path.split('/').length === 1) {
      params.push({ category: path })
    }
  }

  return params
}

// 元数据
export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  const decodedCategory = decodeURIComponent(category)
  const normalizedCategory = normalizePath(decodedCategory)

  // 检查是否是根目录文章
  const post = allPosts.find((p) => normalizePath(p._meta.path) === normalizedCategory)
  if (post && !post.draft) {
    const url = `${SITE_URL}/blog/${normalizedCategory}`
    const publishedTime = post.date.toISOString()
    const modifiedTime = post.updated?.toISOString() || publishedTime

    return {
      title: `${post.title} | ${SITE_NAME}`,
      description: post.description,
      alternates: {
        canonical: url,
      },
      openGraph: {
        title: post.title,
        description: post.description,
        type: 'article',
        publishedTime,
        modifiedTime,
        authors: [AUTHOR],
        tags: post.tags.length > 0 ? post.tags : undefined,
        images: post.cover ? [
          {
            url: post.cover,
            width: 1200,
            height: 630,
            alt: post.title,
          },
        ] : [],
        url,
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description: post.description,
        images: post.cover ? [post.cover] : [],
      },
    }
  }

  const meta = getDirectoryMeta(normalizedCategory, allPosts)
  const url = `${SITE_URL}/blog/${normalizedCategory}`

  return {
    title: `${meta.name} | ${SITE_NAME}`,
    description: meta.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: meta.name,
      description: meta.description,
      type: 'website',
      url,
    },
  }
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  // 解码 URL 编码的参数（中文会被浏览器编码）
  const decodedCategory = decodeURIComponent(category)
  const normalizedCategory = normalizePath(decodedCategory)

  // 检查是否是根目录文章
  const post = allPosts.find((p) => normalizePath(p._meta.path) === normalizedCategory)

  // 如果是文章（包括 index），直接渲染文章内容
  if (post && !post.draft) {
    // 编译 Markdown
    const publishedSlugs = allPosts.filter((p) => !p.draft).map((p) => normalizePath(p._meta.path))
    const { html } = await compileMarkdown(post.content, {
      publishedSlugs,
      enableMath: post.math ?? false,
      currentPath: normalizedCategory,
    })

    // 提取目录
    const toc = extractTocFromHtml(html)

    // 查找反向链接
    const backlinks = allPosts
      .filter((p) => !p.draft && p.outboundLinks?.includes(normalizedCategory))
      .map((p) => ({
        title: p.title,
        slug: normalizePath(p._meta.path),
      }))

    // JSON-LD 结构化数据
    const url = `${SITE_URL}/blog/${normalizedCategory}`
    const breadcrumbList = [
      {
        '@type': 'ListItem',
        position: 1,
        name: '首页',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: '全部文章',
        item: `${SITE_URL}/blog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: url,
      },
    ]

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BlogPosting',
          '@id': `${url}#article`,
          headline: post.title,
          description: post.description,
          image: post.cover ? post.cover : undefined,
          datePublished: post.date.toISOString(),
          dateModified: post.updated?.toISOString() || post.date.toISOString(),
          author: {
            '@type': 'Person',
            name: AUTHOR,
          },
          publisher: {
            '@type': 'Organization',
            name: SITE_NAME,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': url,
          },
          url,
          inLanguage: 'zh-CN',
          keywords: post.tags.length > 0 ? post.tags.join(', ') : undefined,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbList,
        },
      ],
    }

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className="min-h-screen bg-[var(--background)]">
        <ReadingProgressBar />
        {toc.length > 0 && <TableOfContents items={toc} />}

        <article className="mx-auto max-w-3xl px-4 py-12">
          <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
            <Link href="/" className="hover:text-[var(--link)] transition-colors">首页</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-[var(--link)] transition-colors">全部文章</Link>
            <span>/</span>
            <span className="text-[var(--foreground)] font-medium truncate max-w-[200px]">{post.title}</span>
          </nav>

          <header className="mb-12">
            <div className="mb-6 flex items-center gap-4 text-sm text-[var(--muted-foreground)]">
              <time dateTime={post.date.toISOString()}>{formatDate(post.date)}</time>
              {post.category && <span>·</span>}
              {post.category && <span>{post.category}</span>}
              <span>·</span>
              <PostViews slug={`/blog/${normalizedCategory}`} />
            </div>

            <h1 className="mb-6 text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
              {post.title}
            </h1>

            {post.description && (
              <p className="text-lg text-[var(--muted-foreground)]">{post.description}</p>
            )}

            {post.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--muted)] px-3 py-1 text-sm text-[var(--muted-foreground)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </header>

          {post.cover && (
            <div className="mb-12 overflow-hidden rounded-lg">
              <Image
                src={post.cover}
                alt={post.title}
                width={1200}
                height={630}
                className="w-full object-cover"
                priority
              />
            </div>
          )}

          <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />

          {backlinks.length > 0 && <Backlinks links={backlinks} />}

          <nav className="mt-16 flex justify-between border-t border-[var(--border)] pt-8">
            <Link href="/blog" className="text-[var(--muted-foreground)] transition-colors hover:text-[var(--link)]">
              ← 返回文章列表
            </Link>
          </nav>
        </article>
      </div>
      </>
    )
  }

  // 分类页面逻辑 - 使用动态元数据
  const meta = getDirectoryMeta(normalizedCategory, allPosts)

  // 筛选该分类下的文章（包括 MOC 文件）
  const categoryPosts = getDirectoryPosts(normalizedCategory, allPosts)
    .sort((a, b) => b.date.getTime() - a.date.getTime())

  if (categoryPosts.length === 0) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-[var(--background)] py-12">
      <div className="mx-auto max-w-6xl px-4">
        {/* 面包屑 */}
        <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          <Link href="/blog" className="hover:text-[var(--link)] transition-colors">
            全部文章
          </Link>
          <span>/</span>
          <span className="text-[var(--foreground)]">{meta.name}</span>
        </nav>

        {/* 分类标题 */}
        <div className="mb-12">
          <div className="flex items-center gap-4 mb-4">
            <span className="text-4xl">{meta.icon || '📁'}</span>
            <h1 className="text-3xl font-semibold text-[var(--foreground)]">
              {meta.name}
            </h1>
          </div>
          <p className="text-[var(--muted-foreground)]">
            {meta.description} · 共 {categoryPosts.length} 篇文章
          </p>
        </div>

        {/* 文章列表 */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categoryPosts.map((post, index) => (
            <BlogCard key={post._meta.path} post={post} index={index} />
          ))}
        </div>
      </div>
    </div>
  )
}

export const revalidate = 3600
