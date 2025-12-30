'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

interface CodeBlockProps {
  children?: React.ReactNode
  className?: string
  language?: string
  [key: string]: any
}

export function Pre({ children, className, ...props }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  // 提取代码内容用于复制
  const extractCode = (node: React.ReactNode): string => {
    if (typeof node === 'string') return node
    if (Array.isArray(node)) return node.map(extractCode).join('')
    if (node && typeof node === 'object' && 'props' in node) {
      return extractCode((node as any).props.children)
    }
    return ''
  }

  const codeContent = extractCode(children)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // 降级方案
      const textarea = document.createElement('textarea')
      textarea.value = codeContent
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // 提取语言标识
  const language = (props as any).className?.replace(/language-/, '') || 'code'

  return (
    <div className="group relative my-4 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-500/80" />
          <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
          <div className="h-3 w-3 rounded-full bg-green-500/80" />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--muted-foreground)]">
            {language}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-xs text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
            aria-label="复制代码"
          >
            {copied ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                已复制
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                复制
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="!my-0 !rounded-none !border-0 !bg-transparent p-4" {...props}>
        {children}
      </pre>
    </div>
  )
}

export function Code({ children, className, ...props }: CodeBlockProps) {
  const codeString = typeof children === 'string' ? children : String(children)
  const lines = codeString.split('\n')

  // 如果是代码块（多行），添加行号
  const isCodeBlock = lines.length > 1

  if (isCodeBlock) {
    return (
      <div className="relative">
        {/* 行号 */}
        <div className="absolute left-0 top-0 -ml-8 flex select-none flex-col gap-0 text-right text-xs text-[var(--muted-foreground)] opacity-50">
          {lines.map((_, i) => (
            <span key={i} className="leading-6 pr-2">
              {i + 1}
            </span>
          ))}
        </div>
        <code className={cn(className, 'font-mono text-sm')} {...props}>
          {children}
        </code>
      </div>
    )
  }

  return (
    <code className={cn(className, 'font-mono text-sm')} {...props}>
      {children}
    </code>
  )
}
