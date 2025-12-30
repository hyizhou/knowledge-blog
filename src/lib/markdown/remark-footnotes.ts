import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Parent, HTML } from 'mdast'

interface FootnoteDefinition {
  id: string
  content: string
}

export const remarkFootnotes: Plugin<[], Root> = () => {
  return (tree) => {
    const definitions: Map<string, FootnoteDefinition> = new Map()

    // 第一步：收集脚注定义
    visit(tree, 'paragraph', (node, index, parent) => {
      if (!parent || index === undefined) return

      const textNode = node.children[0]
      if (!textNode || textNode.type !== 'text') return

      // 匹配脚注定义: [^1]: 脚注内容
      const match = textNode.value.match(/^\[\^([^\]]+)\]:\s*(.+)$/)
      if (!match) return

      const [, id, content] = match
      definitions.set(id, { id, content })

      // 移除定义节点（会在后面统一处理）
      ;(parent as Parent).children.splice(index, 1)
    })

    // 如果没有脚注定义，直接返回
    if (definitions.size === 0) return

    // 第二步：替换脚注引用
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return

      // 匹配脚注引用: [^1] 或 [^note]
      const footnoteRegex = /\[\^([^\]]+)\]/g
      const matches = Array.from(node.value.matchAll(footnoteRegex))

      if (matches.length === 0) return

      const newNodes: any[] = []
      let lastIndex = 0

      for (const match of matches) {
        const [fullMatch, id] = match
        const matchStart = match.index!
        const matchEnd = matchStart + fullMatch.length

        // 添加匹配前的文本
        if (matchStart > lastIndex) {
          newNodes.push({
            type: 'text',
            value: node.value.slice(lastIndex, matchStart),
          })
        }

        // 创建脚注引用链接（带 hover 内容）
        const definition = definitions.get(id)
        if (definition) {
          // 转义 HTML 特殊字符
          const escapedContent = definition.content
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')

          newNodes.push({
            type: 'html',
            value: `<sup class="footnote-ref"><a href="#footnote-${id}" id="ref-${id}"
              class="text-[var(--link)] hover:underline no-underline footnote-hover-trigger"
              data-footnote-content="${escapedContent}">[${id}]</a></sup>`,
          })
        }

        lastIndex = matchEnd
      }

      // 添加剩余文本
      if (lastIndex < node.value.length) {
        newNodes.push({
          type: 'text',
          value: node.value.slice(lastIndex),
        })
      }

      // 替换原节点
      if (newNodes.length > 0) {
        ;(parent as Parent).children.splice(index, 1, ...newNodes)
      }
    })

    // 第三步：在文档末尾添加脚注列表
    const definitionIds = Array.from(definitions.keys())

    if (definitionIds.length > 0) {
      const footnoteListHtml = `
        <div class="footnotes mt-8 border-t border-[var(--border)] pt-4">
          <h3 class="text-sm font-semibold text-[var(--foreground)] mb-3">脚注</h3>
          <ol class="text-sm text-[var(--muted-foreground)] space-y-2">
            ${definitionIds.map((id, index) => `
              <li id="footnote-${id}" class="leading-relaxed">
                <span class="font-medium">${id}.</span>
                ${definitions.get(id)?.content || ''}
                <a href="#ref-${id}" class="ml-2 text-[var(--link)] hover:underline text-xs">↩</a>
              </li>
            `).join('')}
          </ol>
        </div>
      `

      // 添加到文档末尾
      ;(tree as any).children.push({
        type: 'html',
        value: footnoteListHtml,
      })
    }
  }
}
