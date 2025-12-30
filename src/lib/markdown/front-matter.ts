/**
 * Front Matter 解析和生成工具
 */

export interface ParsedFrontMatter {
  frontMatter: Record<string, any>
  content: string
  contentStart: number
}

/**
 * 解析 Front Matter
 */
export function parseFrontMatter(content: string): ParsedFrontMatter {
  const match = content.match(/^---\n([\s\S]+?)\n---/)
  if (!match) {
    return { frontMatter: {}, content, contentStart: 0 }
  }

  const frontMatter: Record<string, any> = {}
  const lines = match[1].split('\n')

  for (const line of lines) {
    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) continue

    const key = line.slice(0, colonIndex).trim()
    const rawValue = line.slice(colonIndex + 1).trim()

    frontMatter[key] = parseValue(rawValue)
  }

  return {
    frontMatter,
    content: match[2] || '',
    contentStart: match[0].length,
  }
}

/**
 * 解析单个值
 */
function parseValue(value: string): any {
  // 数组
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
      .slice(1, -1)
      .split(',')
      .map((v) => v.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
  }
  // 布尔值
  if (value === 'true') return true
  if (value === 'false') return false
  // 字符串（去除引号）
  if (value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1)
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1)

  return value
}

/**
 * 生成 Front Matter 字符串
 */
export function generateFrontMatter(frontMatter: Record<string, any>): string {
  const lines = ['---']

  // 默认字段
  const defaultFields: Array<{ key: string; defaultValue?: any; formatter?: (v: any) => string }> = [
    { key: 'title', defaultValue: '' },
    { key: 'date', formatter: (v) => `date: "${v}"` },
    { key: 'tags', defaultValue: [], formatter: (v) => Array.isArray(v) && v.length > 0 ? `tags: [${v.map((t: string) => `"${t}"`).join(', ')}]` : 'tags: []' },
    { key: 'draft', formatter: (v) => `draft: ${v !== false}` },
    { key: 'category' },
    { key: 'cover' },
    { key: 'description', defaultValue: '' },
  ]

  for (const field of defaultFields) {
    const value = frontMatter[field.key]

    if (value === undefined || value === null) {
      if (field.defaultValue !== undefined) {
        lines.push(`${field.key}: ${JSON.stringify(field.defaultValue)}`)
      }
      continue
    }

    if (field.formatter) {
      lines.push(field.formatter(value))
    } else if (typeof value === 'boolean') {
      lines.push(`${field.key}: ${value}`)
    } else if (Array.isArray(value)) {
      lines.push(`${field.key}: [${value.map((v) => `"${v}"`).join(', ')}]`)
    } else {
      lines.push(`${field.key}: "${value}"`)
    }
  }

  lines.push('---', '')
  return lines.join('\n')
}

/**
 * 构建完整内容（front matter + markdown）
 */
export function buildFullContent(frontMatter: Record<string, any>, markdownContent: string): string {
  // 确保 title 存在
  if (!frontMatter.title) {
    frontMatter = { ...frontMatter, title: '' }
  }

  return generateFrontMatter(frontMatter) + markdownContent
}
