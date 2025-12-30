import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root } from 'mdast'
import { toString } from 'mdast-util-to-string'

// 生成 slug 的函数
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5\-]+/g, '')
    .replace(/\-+/g, '-')
}

export const rehypeSlug: Plugin<[], Root> = () => {
  return (tree) => {
    visit(tree, 'element', (node: any) => {
      // 为 h1-h6 添加 id
      if (/^h[1-6]$/.test(node.tagName)) {
        const text = toString(node)
        const id = slugify(text)

        if (!node.properties) {
          node.properties = {}
        }
        node.properties.id = id
      }
    })
  }
}
