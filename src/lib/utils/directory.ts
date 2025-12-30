import type { Post } from '.content-collections/generated'

// 规范化路径函数
export function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

// 目录元数据类型
export interface DirectoryMeta {
  name: string
  description: string
  icon?: string
}

// 默认目录图标映射（可选，用于美化）
const defaultIcons: Record<string, string> = {
  dev: '💻',
  notes: '📚',
  life: '🌱',
  blog: '📝',
  docs: '📖',
  projects: '🚀',
  about: '👋',
}

// 获取目录元数据 - 动态从目录同名 .md 文件读取
export function getDirectoryMeta(
  directory: string,
  allPosts: Post[]
): DirectoryMeta {
  const normalizedDir = normalizePath(directory)

  // 查找目录同名文件 (如 dev/dev.md)
  const mocFile = allPosts.find((p) => {
    const path = normalizePath(p._meta.path)
    const parts = path.split('/')
    return parts.length === 2 && parts[0] === normalizedDir && parts[1] === normalizedDir
  })

  if (mocFile && !mocFile.draft) {
    return {
      name: mocFile.title,
      description: mocFile.description || `${normalizedDir} 目录下的文章`,
      icon: mocFile.icon,
    }
  }

  // 如果没有找到 MOC 文件，使用目录名作为默认值
  return {
    name: normalizedDir,
    description: `${normalizedDir} 目录下的文章`,
    icon: defaultIcons[normalizedDir] || '📁',
  }
}

// 获取目录下的文章（包括 MOC 文件）
export function getDirectoryPosts(directory: string, allPosts: Post[]): Post[] {
  const normalizedDir = normalizePath(directory)
  return allPosts.filter((post) => {
    if (post.draft) return false
    const path = normalizePath(post._meta.path)
    const parts = path.split('/')

    // 根目录文章
    if (parts.length === 1 && normalizedDir === '') {
      return true
    }

    // 目录下的所有文章（包括 MOC 文件）
    if (parts.length === 2 && parts[0] === normalizedDir) {
      return true
    }

    return false
  })
}

// 获取 MOC 文件（目录同名文件）
export function getDirectoryMocFile(directory: string, allPosts: Post[]): Post | undefined {
  const normalizedDir = normalizePath(directory)
  return allPosts.find((p) => {
    if (p.draft) return false
    const path = normalizePath(p._meta.path)
    const parts = path.split('/')
    return parts.length === 2 && parts[0] === normalizedDir && parts[1] === normalizedDir
  })
}

// 按目录分组文章
export function groupByDirectory(posts: Post[]) {
  const groups = new Map<string, { meta: DirectoryMeta; posts: Post[] }>()
  const rootPosts: Post[] = []

  for (const post of posts) {
    const path = normalizePath(post._meta.path)
    const parts = path.split('/')

    if (parts.length === 1) {
      // 根目录文章
      rootPosts.push(post)
    } else if (parts.length === 2) {
      // 子目录文章
      const dir = parts[0]

      if (!groups.has(dir)) {
        groups.set(dir, {
          meta: getDirectoryMeta(dir, posts),
          posts: [],
        })
      }

      // 所有文件都加入文章列表（包括 MOC 文件）
      groups.get(dir)!.posts.push(post)
    }
  }

  return { rootPosts, groups }
}
