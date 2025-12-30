import Link from 'next/link'

export interface Backlink {
  title: string
  slug: string
}

// 规范化路径函数：将反斜杠转换为正斜杠
function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

export function Backlinks({ links }: { links: Backlink[] }) {
  if (links.length === 0) return null

  return (
    <section className="mt-12 border-t border-[var(--border)] pt-8">
      <h2 className="mb-4 text-lg font-semibold text-[var(--foreground)]">
        反向链接
      </h2>
      <p className="mb-4 text-sm text-[var(--muted-foreground)]">
        有 {links.length} 篇文章引用了本文
      </p>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.slug}>
            <Link
              href={`/blog/${normalizePath(link.slug)}`}
              className="block rounded-lg bg-[var(--muted)] px-4 py-3 transition-colors hover:bg-[var(--accent)] hover:text-[var(--link)]"
            >
              {link.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
