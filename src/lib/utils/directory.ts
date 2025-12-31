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

// 子目录卡片类型
export interface SubdirectoryCard {
  name: string           // 子目录名称，如 "frontend"
  path: string           // 完整路径，如 "dev/frontend"
  count: number          // 该目录下的文章数量
  meta?: DirectoryMeta   // 可选的元数据（从 frontend/frontend.md 读取）
}

// 目录内容结果
export interface DirectoryContent {
  posts: Post[]                  // 该目录下的直接文章
  subdirectories: SubdirectoryCard[]  // 子目录列表
}

// 默认目录图标映射
const defaultIcons: Record<string, string> = {
  dev: '💻',
  notes: '📚',
  life: '🌱',
  blog: '📝',
  docs: '📖',
  projects: '🚀',
  about: '👋',
  python: '🐍',
  frontend: '🎨',
  backend: '⚙️',
}

/**
 * 获取指定路径的目录元数据
 * @param path 路径，如 "dev" 或 "dev/frontend"
 * @param allPosts 所有文章
 * @returns 目录元数据
 */
export function getDirectoryMeta(
  path: string,
  allPosts: Post[]
): DirectoryMeta {
  const normalizedPath = normalizePath(path)
  const parts = normalizedPath.split('/')

  // 查找路径同名文件 (如 dev/dev.md 或 dev/frontend/frontend.md)
  const mocPath = `${normalizedPath}/${parts[parts.length - 1]}`
  const mocFile = allPosts.find((p) => {
    if (p.draft) return false
    const postPath = normalizePath(p._meta.path)
    return postPath === mocPath
  })

  if (mocFile) {
    return {
      name: mocFile.title,
      description: mocFile.description || `${parts[parts.length - 1]} 系列下的文章`,
      icon: mocFile.icon,
    }
  }

  // 如果没有找到 MOC 文件，使用目录名作为默认值
  const dirName = parts[parts.length - 1]
  return {
    name: dirName,
    description: `${dirName} 系列下的文章`,
    icon: defaultIcons[dirName] || '📁',
  }
}

/**
 * 获取指定路径下的内容（直接文章 + 子目录列表）
 * @param path 路径，空字符串表示根目录，"dev" 表示 dev 系列，"dev/frontend" 表示 frontend 子目录
 * @param allPosts 所有文章
 * @returns 目录内容
 */
export function getDirectoryContent(path: string, allPosts: Post[]): DirectoryContent {
  const normalizedPath = normalizePath(path)
  const pathParts = normalizedPath === '' ? [] : normalizedPath.split('/')
  const depth = pathParts.length

  const posts: Post[] = []
  const subdirectoryMap = new Map<string, { posts: Post[]; meta?: DirectoryMeta }>()

  for (const post of allPosts) {
    if (post.draft) continue
    const postPath = normalizePath(post._meta.path)
    const parts = postPath.split('/')

    // 跳过不属于该路径的文章
    if (depth === 0) {
      // 根目录：只收集 parts.length === 1 的文章
      if (parts.length === 1) {
        posts.push(post)
      } else if (parts.length >= 2) {
        // 第一层目录作为子目录
        const subdir = parts[0]
        if (!subdirectoryMap.has(subdir)) {
          subdirectoryMap.set(subdir, { posts: [] })
        }
        subdirectoryMap.get(subdir)!.posts.push(post)
      }
    } else {
      // 非根目录：检查路径前缀是否匹配
      const isUnderPath = parts.slice(0, depth).join('/') === normalizedPath
      if (!isUnderPath) continue

      if (parts.length === depth + 1) {
        // 直接在该目录下的文章
        posts.push(post)
      } else if (parts.length >= depth + 2) {
        // 子目录中的文章
        const subdir = parts[depth]
        if (!subdirectoryMap.has(subdir)) {
          subdirectoryMap.set(subdir, { posts: [] })
        }
        subdirectoryMap.get(subdir)!.posts.push(post)
      }
    }
  }

  // 构建子目录卡片
  const subdirectories: SubdirectoryCard[] = Array.from(subdirectoryMap.entries())
    .map(([name, { posts: subdirPosts }]) => {
      const subdirPath = normalizedPath === '' ? name : `${normalizedPath}/${name}`
      // 尝试读取子目录的元数据
      const metaParts = subdirPath.split('/')
      const metaPath = `${subdirPath}/${metaParts[metaParts.length - 1]}`
      const metaFile = allPosts.find((p) => {
        if (p.draft) return false
        return normalizePath(p._meta.path) === metaPath
      })

      return {
        name,
        path: subdirPath,
        count: subdirPosts.length,
        meta: metaFile ? {
          name: metaFile.title,
          description: metaFile.description || `${name} 系列下的文章`,
          icon: metaFile.icon,
        } : undefined,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  return { posts, subdirectories }
}

/**
 * 获取 MOC 文件（目录同名文件）
 * @param path 路径
 * @param allPosts 所有文章
 * @returns MOC 文件或 undefined
 */
export function getDirectoryMocFile(path: string, allPosts: Post[]): Post | undefined {
  const normalizedPath = normalizePath(path)
  const parts = normalizedPath.split('/')
  const mocPath = `${normalizedPath}/${parts[parts.length - 1]}`

  return allPosts.find((p) => {
    if (p.draft) return false
    return normalizePath(p._meta.path) === mocPath
  })
}

// 按系列分组文章（用于博客列表页）
export function groupByDirectory(posts: Post[]) {
  const groups = new Map<string, { meta: DirectoryMeta; posts: Post[] }>()
  const rootPosts: Post[] = []

  for (const post of posts) {
    const path = normalizePath(post._meta.path)
    const parts = path.split('/')

    if (parts.length === 1) {
      // 根目录文章
      rootPosts.push(post)
    } else if (parts.length >= 2) {
      // 第一层目录作为系列
      const series = parts[0]

      if (!groups.has(series)) {
        groups.set(series, {
          meta: getDirectoryMeta(series, posts),
          posts: [],
        })
      }

      // 所有文件都加入系列列表
      groups.get(series)!.posts.push(post)
    }
  }

  return { rootPosts, groups }
}

// ============ 以下为兼容旧代码的函数，已废弃 ============

/** @deprecated 使用 getDirectoryContent 替代 */
export function getSeriesPosts(series: string, allPosts: Post[]): Post[] {
  const { posts, subdirectories } = getDirectoryContent(series, allPosts)
  // 返回所有文章（包括子目录中的）
  const subdirectoryPosts = subdirectories.flatMap(dir => {
    const { posts: subdirPosts } = getDirectoryContent(dir.path, allPosts)
    return subdirPosts
  })
  return [...posts, ...subdirectoryPosts]
}

/** @deprecated 使用 getDirectoryContent 替代 */
export interface SubdirectoryGroup {
  name: string
  posts: Post[]
}

/** @deprecated 使用 getDirectoryContent 替代 */
export interface SeriesPostsGroup {
  rootPosts: Post[]
  subdirectoryGroups: SubdirectoryGroup[]
}

/** @deprecated 使用 getDirectoryContent 替代 */
export function getSeriesPostsGrouped(series: string, allPosts: Post[]): SeriesPostsGroup {
  const { posts, subdirectories } = getDirectoryContent(series, allPosts)
  return {
    rootPosts: posts,
    subdirectoryGroups: subdirectories.map(dir => ({
      name: dir.name,
      posts: getDirectoryContent(dir.path, allPosts).posts,
    })),
  }
}
