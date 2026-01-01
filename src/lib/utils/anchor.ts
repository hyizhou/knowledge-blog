/**
 * 锚点 ID 工具函数
 * 纯函数，无副作用，可在客户端和服务端使用
 */

/**
 * 根据 slug 和 link_index 生成锚点 ID
 *
 * 渲染层和组件层使用相同的规则生成 anchorId，确保跳转正确
 *
 * @param slug - 文章 slug
 * @param linkIndex - 链接在文章中的序号
 * @returns 锚点 ID，格式为 `${slug}-link-${index}`
 *
 * @example
 * generateAnchorId('blog/hello-world', 0)  // 'blog/hello-world-link-0'
 * generateAnchorId('blog/hello-world', 1)  // 'blog/hello-world-link-1'
 */
export function generateAnchorId(slug: string, linkIndex: number): string {
  return `${slug}-link-${linkIndex}`
}
