/**
 * BlockNote 编辑器组件 - Notion 风格的块编辑器
 * 支持 Markdown 导入/导出，主题自动跟随页面
 */

'use client'

import { useEffect, useMemo, useCallback, useRef } from 'react'
import { BlockNoteEditor as BNEditor, PartialBlock } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import { useCreateBlockNote } from '@blocknote/react'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'

// 浅色主题
const lightTheme = {
  colors: {
    editor: {
      text: '#1E293B',
      background: '#F9FAFB',
    },
    sidebar: {
      text: '#64748B',
      background: '#F1F5F9',
    },
    code: {
      background: '#E2E8F0',
      text: '#1E293B',
    },
  },
}

// 深色主题
const darkTheme = {
  colors: {
    editor: {
      text: '#E2E8F0',
      background: '#0F172A',
    },
    sidebar: {
      text: '#94A3B8',
      background: '#1E293B',
    },
    code: {
      background: '#1E293B',
      text: '#E2E8F0',
    },
  },
}

interface BlockNoteEditorProps {
  initialMarkdown: string
  onChange: (markdown: string) => void
  isDark?: boolean
}

// Markdown 转 BlockNote 块
function markdownToBlocks(markdown: string): PartialBlock[] {
  if (!markdown.trim()) return []

  const blocks: PartialBlock[] = []
  const lines = markdown.split('\n')
  const listItems: { content: string; type: 'bullet' | 'numbered' }[] = []
  let inCodeBlock = false
  let inFrontMatter = false
  let codeContent = ''
  let codeLang = ''

  const flushList = () => {
    if (listItems.length === 0) return
    const type = listItems[0].type
    blocks.push({
      type: type === 'bullet' ? 'bulletListItem' : 'numberedListItem',
      content: listItems.map((item) => ({ type: 'text' as const, text: item.content, styles: {} })),
    })
    listItems.length = 0
  }

  for (const line of lines) {
    // Front Matter
    if (line === '---') {
      if (!inFrontMatter) {
        inFrontMatter = true
      } else {
        inFrontMatter = false
      }
      blocks.push({ type: 'paragraph', content: [{ type: 'text' as const, text: '---', styles: {} }] })
      continue
    }
    if (inFrontMatter) {
      blocks.push({ type: 'paragraph', content: [{ type: 'text' as const, text: line, styles: {} }] })
      continue
    }

    // 代码块
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        blocks.push({ type: 'codeBlock', content: codeContent, language: codeLang || 'plaintext' })
        codeContent = ''
        codeLang = ''
      } else {
        flushList()
        codeLang = line.slice(3).trim()
      }
      inCodeBlock = !inCodeBlock
      continue
    }
    if (inCodeBlock) {
      codeContent += line + '\n'
      continue
    }

    // 标题
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      flushList()
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6,
        content: [{ type: 'text' as const, text: headingMatch[2], styles: {} }],
      })
      continue
    }

    // 列表
    const bulletMatch = line.match(/^[-*]\s+(.+)$/)
    const numMatch = line.match(/^\d+\.\s+(.+)$/)
    if (bulletMatch) {
      listItems.push({ content: bulletMatch[1], type: 'bullet' })
      continue
    }
    if (numMatch) {
      listItems.push({ content: numMatch[1], type: 'numbered' })
      continue
    }

    // 引用
    if (line.startsWith('>')) {
      flushList()
      blocks.push({
        type: 'quote',
        content: [{ type: 'text' as const, text: line.slice(1).trim(), styles: {} }],
      })
      continue
    }

    // 空行
    if (!line.trim()) {
      flushList()
      blocks.push({ type: 'paragraph', content: [] })
      continue
    }

    // 普通段落
    flushList()
    blocks.push({
      type: 'paragraph',
      content: [{ type: 'text' as const, text: line, styles: {} }],
    })
  }

  flushList()
  return blocks
}

// BlockNote 块转 Markdown
function blocksToMarkdown(blocks: PartialBlock[]): string {
  const lines: string[] = []

  for (const block of blocks) {
    switch (block.type) {
      case 'heading':
        const level = '#'.repeat(block.level || 1)
        const text = block.content?.map((c: any) => c.text || '').join('') || ''
        if (text) lines.push(`${level} ${text}`)
        break

      case 'paragraph': {
        const text = block.content?.map((c: any) => c.text || '').join('') || ''
        text ? lines.push(text) : lines.push('')
        break
      }

      case 'bulletListItem': {
        const text = block.content?.map((c: any) => c.text || '').join('') || ''
        lines.push(`- ${text}`)
        break
      }

      case 'numberedListItem': {
        const text = block.content?.map((c: any) => c.text || '').join('') || ''
        lines.push(`1. ${text}`)
        break
      }

      case 'quote': {
        const text = block.content?.map((c: any) => c.text || '').join('') || ''
        lines.push(`> ${text}`)
        break
      }

      case 'codeBlock':
        lines.push('```' + (block.language || ''))
        lines.push(block.content || '')
        lines.push('```')
        break
    }
  }

  return lines.join('\n')
}

export function BlockNoteEditor({ initialMarkdown, onChange, isDark }: BlockNoteEditorProps) {
  const initialBlocks = useMemo(() => markdownToBlocks(initialMarkdown), [initialMarkdown])

  const editor: BNEditor = useCreateBlockNote({
    initialContent: initialBlocks.length > 0 ? initialBlocks : undefined,
  })

  const initializedRef = useRef(false)

  const handleChange = useCallback(() => {
    initializedRef.current = true
    onChange(blocksToMarkdown(editor.document))
  }, [editor, onChange])

  useEffect(() => {
    editor.onChange(handleChange)
  }, [editor, handleChange])

  // 初始化加载内容
  useEffect(() => {
    if (!initializedRef.current && initialMarkdown) {
      const blocks = markdownToBlocks(initialMarkdown)
      if (blocks.length > 0) {
        editor.replaceBlocks(editor.document, blocks)
      }
    }
  }, [initialMarkdown, editor])

  return (
    <div className="h-full">
      <BlockNoteView
        editor={editor}
        theme={isDark ? darkTheme : lightTheme}
        sideMenu={true}
        slashMenu={true}
      />
    </div>
  )
}
