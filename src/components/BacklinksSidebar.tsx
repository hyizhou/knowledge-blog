'use client'

import Link from 'next/link'

export interface Backlink {
  title: string
  slug: string
}

interface BacklinksSidebarProps {
  links: Backlink[]
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

export function BacklinksSidebar({ links }: BacklinksSidebarProps) {
  if (links.length === 0) return null

  return (
    <aside className="hidden lg:block fixed left-8 top-32 w-56 max-h-[calc(100vh-200px)] overflow-y-auto">
      <div>
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7h10v10"/><path d="M7 17L17 7"/>
          </svg>
          引用本文
          <span className="ml-auto rounded-full bg-[var(--muted)] px-2 py-0.5 text-[10px]">
            {links.length}
          </span>
        </div>
        <ul className="space-y-1">
          {links.map((link) => (
            <li key={link.slug}>
              <Link
                href={`/blog/${normalizePath(link.slug)}`}
                className="block py-1.5 px-2 text-sm rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--link)] line-clamp-2"
              >
                {link.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}