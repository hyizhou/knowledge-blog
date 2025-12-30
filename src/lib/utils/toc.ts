export interface TocItem {
  id: string
  text: string
  level: number
  children?: TocItem[]
}

// 从 HTML 中提取标题的工具函数（服务端可用）
export function extractTocFromHtml(html: string): TocItem[] {
  const headingRegex = /<h([1-6])[^>]*id="([^"]+)"[^>]*>(.*?)<\/h\1>/gi
  const items: TocItem[] = []
  const stack: { item: TocItem; level: number }[] = []

  let match
  while ((match = headingRegex.exec(html)) !== null) {
    const [, levelStr, id, text] = match
    const level = parseInt(levelStr, 10)

    // 移除 HTML 标签，只保留纯文本
    const cleanText = text.replace(/<[^>]+>/g, '').trim()

    const item: TocItem = { id, text, level }

    // 找到父级
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop()
    }

    if (stack.length === 0) {
      items.push(item)
    } else {
      const parent = stack[stack.length - 1].item
      if (!parent.children) {
        parent.children = []
      }
      parent.children.push(item)
    }

    stack.push({ item, level })
  }

  return items
}
