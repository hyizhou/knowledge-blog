import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { allPosts } from '.content-collections/generated'
import { formatDate } from '@/lib/utils'
import { compileMarkdown, setEmbedData } from '@/lib/markdown'
import { Backlinks } from '@/components/Backlinks'
import { TableOfContents } from '@/components/TableOfContents'
import { ReadingProgressBar } from '@/components/ReadingProgressBar'
import { PostViews } from '@/components/PostViews'
import { extractTocFromHtml } from '@/lib/utils/toc'
import { normalizePath, getDirectoryMeta } from '@/lib/utils/directory'

// 初始化嵌入数据（所有已发布文章）
const embedData = allPosts
  .filter((p) => !p.draft)
  .map((p) => ({
    slug: normalizePath(p._meta.path),
    content: p.content,
    title: p.title,
  }))
setEmbedData(embedData)

export async function generateStaticParams() {
  // 只生成多层级路径的参数（2段以上），根文章由 [category] 路由处理
  return allPosts
    .filter((post) => normalizePath(post._meta.path).split('/').length > 1)
    .map((post) => ({
      slug: normalizePath(post._meta.path).split('/'),
    }))
}

// 站点配置
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'
const SITE_NAME = '知识博客'
const AUTHOR = '知识博客'

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  // 解码 URL 编码的参数（中文会被浏览器编码）
  const decodedSlug = slug.map(segment => decodeURIComponent(segment))
  const slugPath = Array.isArray(decodedSlug) ? decodedSlug.join('/') : decodedSlug
  const post = allPosts.find((p) => normalizePath(p._meta.path) === slugPath)

  if (!post) {
    return {
      title: '文章未找到',
    }
  }

  const url = `${SITE_URL}/blog/${slugPath}`
  const publishedTime = post.date.toISOString()
  const modifiedTime = post.updated?.toISOString() || publishedTime

  return {
    title: `${post.title} | ${SITE_NAME}`,
    description: post.description || `${post.title} - ${SITE_NAME}`,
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

export default async function BlogPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  // 解码 URL 编码的参数（中文会被浏览器编码）
  const decodedSlug = slug.map(segment => decodeURIComponent(segment))
  const slugPath = Array.isArray(decodedSlug) ? decodedSlug.join('/') : decodedSlug
  const post = allPosts.find((p) => normalizePath(p._meta.path) === slugPath)

  if (!post || post.draft) {
    notFound()
  }

  // 编译 Markdown
  const publishedSlugs = allPosts.filter((p) => !p.draft).map((p) => normalizePath(p._meta.path))
  const { html } = await compileMarkdown(post.content, {
    publishedSlugs,
    enableMath: post.math ?? false,
    currentPath: slugPath,
  })

  // 提取目录
  const toc = extractTocFromHtml(html)

  // 查找反向链接
  const backlinks = allPosts
    .filter((p) => !p.draft && p.outboundLinks?.includes(slugPath))
    .map((p) => ({
      title: p.title,
      slug: normalizePath(p._meta.path),
    }))

  // 构建面包屑
  const pathParts = slugPath.split('/')
  const breadcrumbs = [
    { name: '首页', href: '/' },
    { name: '全部文章', href: '/blog' },
  ]

  // 如果在子目录下，添加目录链接
  if (pathParts.length > 1) {
    const dir = pathParts[0]
    const dirMeta = getDirectoryMeta(dir, allPosts)
    breadcrumbs.push({
      name: dirMeta.name,
      href: `/blog/${dir}`,
    })
  }

  // 构建面包屑导航用于 JSON-LD
  const breadcrumbList = breadcrumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: `${SITE_URL}${crumb.href}`,
  }))

  // 添加当前文章到面包屑
  breadcrumbList.push({
    '@type': 'ListItem',
    position: breadcrumbs.length + 1,
    name: post.title,
    item: `${SITE_URL}/blog/${slugPath}`,
  })

  // JSON-LD 结构化数据
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${SITE_URL}/blog/${slugPath}#article`,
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
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_URL}/logo.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/blog/${slugPath}`,
        },
        url: `${SITE_URL}/blog/${slugPath}`,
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
      {/* JSON-LD 结构化数据 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-[var(--background)]">
        {/* 阅读进度条 */}
        <ReadingProgressBar />

      {/* 目录导航 */}
      {toc.length > 0 && <TableOfContents items={toc} />}

      <article className="mx-auto max-w-3xl px-4 py-12">
        {/* 面包屑导航 */}
        <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
          {breadcrumbs.map((crumb, index) => (
            <div key={crumb.href} className="flex items-center gap-2">
              {index > 0 && <span>/</span>}
              <Link
                href={crumb.href}
                className="hover:text-[var(--link)] transition-colors"
              >
                {crumb.name}
              </Link>
            </div>
          ))}
          <span>/</span>
          <span className="text-[var(--foreground)] font-medium truncate max-w-[200px]">
            {post.title}
          </span>
        </nav>

        {/* 文章头部 */}
        <header className="mb-12">
          <div className="mb-6 flex items-center gap-4 text-sm text-[var(--muted-foreground)]">
            <time dateTime={post.date.toISOString()}>{formatDate(post.date)}</time>
            {post.category && (
              <>
                <span>·</span>
                <span>{post.category}</span>
              </>
            )}
            <span>·</span>
            <PostViews slug={`/blog/${slugPath}`} />
          </div>

          <h1 className="mb-6 text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
            {post.title}
          </h1>

          {post.description && (
            <p className="text-lg text-[var(--muted-foreground)]">
              {post.description}
            </p>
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

        {/* 封面图 */}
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

        {/* 文章内容 */}
        <div
          className="prose"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {/* 反向链接 */}
        {backlinks.length > 0 && <Backlinks links={backlinks} />}

        {/* 导航 */}
        <nav className="mt-16 flex justify-between border-t border-[var(--border)] pt-8">
          <Link
            href="/blog"
            className="text-[var(--muted-foreground)] transition-colors hover:text-[var(--link)]"
          >
            ← 返回文章列表
          </Link>
        </nav>
      </article>
    </div>
    </>
  )
}

// ISR 配置：每小时重新生成
export const revalidate = 3600
