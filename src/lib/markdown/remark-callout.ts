import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Blockquote, Paragraph, Parent, Content } from 'mdast'
import { unified } from 'unified'
import remarkRehype from 'remark-rehype'
import rehypeStringify from 'rehype-stringify'

const CALLOUT_TYPES = {
  INFO: { icon: 'ℹ️', color: 'blue', title: '信息' },
  NOTE: { icon: '📝', color: 'gray', title: '笔记' },
  TIP: { icon: '💡', color: 'green', title: '提示' },
  WARNING: { icon: '⚠️', color: 'orange', title: '警告' },
  DANGER: { icon: '🚨', color: 'red', title: '危险' },
  SUCCESS: { icon: '✅', color: 'green', title: '成功' },
  QUESTION: { icon: '❓', color: 'purple', title: '问题' },
  QUOTE: { icon: '💬', color: 'zinc', title: '引用' },
  IMPORTANT: { icon: '❗', color: 'red', title: '重要' },
  CAUTION: { icon: '⚡', color: 'yellow', title: '注意' },
}

const COLOR_CLASSES = {
  blue: 'border-l-blue-500 bg-blue-50 dark:bg-blue-950/30',
  gray: 'border-l-gray-500 bg-gray-50 dark:bg-gray-950/30',
  green: 'border-l-green-500 bg-green-50 dark:bg-green-950/30',
  orange: 'border-l-orange-500 bg-orange-50 dark:bg-orange-950/30',
  red: 'border-l-red-500 bg-red-50 dark:bg-red-950/30',
  purple: 'border-l-purple-500 bg-purple-50 dark:bg-purple-950/30',
  zinc: 'border-l-zinc-500 bg-zinc-50 dark:bg-zinc-950/30',
  yellow: 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
}

// 将 MDAST 节点转换为 HTML 字符串
async function nodesToHtml(nodes: Content[]): Promise<string> {
  if (nodes.length === 0) return ''

  const processor = unified()
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeStringify, { allowDangerousHtml: true })

  // 创建一个临时的根节点
  const root: Root = { type: 'root', children: nodes }
  const result = await processor.run(root)
  const html = await processor.stringify(result)

  return String(html).trim()
}

export const remarkCallout: Plugin<[], Root> = () => {
  return async (tree) => {
    // 收集需要处理的 callout（异步处理）
    const replacements: Array<{ index: number; html: string }> = []

    visit(tree, 'blockquote', (node: Blockquote, index, parent) => {
      if (!parent || index === undefined) return

      const firstChild = node.children[0] as Paragraph
      if (!firstChild || firstChild.type !== 'paragraph') return

      const firstText = firstChild.children[0]
      if (!firstText || firstText.type !== 'text') return

      // 匹配 > [!TYPE] 语法
      const match = firstText.value.match(/^\[!(\w+)\]\s*(.*)$/)
      if (!match) return

      const [, type, customTitle] = match
      const calloutType = type.toUpperCase() as keyof typeof CALLOUT_TYPES
      const config = CALLOUT_TYPES[calloutType] || CALLOUT_TYPES.NOTE
      const title = customTitle || config.title
      const colorClass = COLOR_CLASSES[config.color as keyof typeof COLOR_CLASSES]

      // 构建内容节点
      const contentNodes: Content[] = []

      // 处理第一个段落：移除 [!TYPE] 后剩余的内容
      if (customTitle) {
        // 有自定义标题，替换为标题文本
        firstText.value = title
        contentNodes.push(firstChild)
      } else {
        // 无自定义标题，移除标记后的内容
        const remainingChildren = firstChild.children.slice(1)
        if (remainingChildren.length > 0) {
          contentNodes.push({
            type: 'paragraph',
            children: remainingChildren,
          })
        }
      }

      // 添加后续段落
      contentNodes.push(...node.children.slice(1))

      // 标记此节点已处理，避免重复访问
      ;(node as any).calloutProcessed = true

      // 收集替换信息（稍后异步处理）
      replacements.push({
        index,
        html: '', // 稍后填充
        contentNodes,
        title,
        config,
        colorClass,
      } as any)
    })

    // 异步处理所有 callout
    for (const replacement of replacements) {
      const contentHtml = await nodesToHtml(replacement.contentNodes)

      replacement.html = `
        <div class="callout my-4 rounded-r-md border-l-4 p-4 ${replacement.colorClass}">
          <div class="flex items-start gap-2">
            <span class="callout-icon text-lg flex-shrink-0">${replacement.config.icon}</span>
            <div class="flex-1 min-w-0">
              <div class="font-semibold text-sm text-${replacement.config.color}-700 dark:text-${replacement.config.color}-300 mb-2">${replacement.title}</div>
              <div class="callout-content text-sm prose prose-sm dark:prose-invert max-w-none">
                ${contentHtml}
              </div>
            </div>
          </div>
        </div>
      `
    }

    // 执行替换
    for (const replacement of replacements) {
      const { index, html } = replacement
      ;(tree as Parent).children.splice(index, 1, {
        type: 'html',
        value: html,
      } as any)
    }
  }
}
