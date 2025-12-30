import Link from 'next/link'

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--card)] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-[var(--muted-foreground)]">
            © {new Date().getFullYear()} 知识博客. 保留所有权利.
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/rss.xml"
              className="text-sm text-[var(--muted-foreground)] transition-colors hover:text-[var(--link)]"
            >
              RSS
            </Link>
            <Link
              href="https://github.com"
              className="text-sm text-[var(--muted-foreground)] transition-colors hover:text-[var(--link)]"
            >
              GitHub
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
