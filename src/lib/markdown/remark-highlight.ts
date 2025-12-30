import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Parent } from 'mdast'

export const remarkHighlight: Plugin<[], Root> = () => {
  return (tree) => {
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return

      const highlightRegex = /==(.+?)==/g
      if (!highlightRegex.test(node.value)) return

      // 替换 ==text== 为 HTML
      const htmlValue = node.value.replace(
        highlightRegex,
        '<mark class="bg-yellow-200 dark:bg-yellow-800 dark:text-yellow-100 px-0.5 rounded">$1</mark>'
      )

      // 替换为 html 节点
      ;(parent as Parent).children.splice(index, 1, {
        type: 'html',
        value: htmlValue,
      })
    })
  }
}
