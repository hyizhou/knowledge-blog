/**
 * 站点配置类型定义
 */

export interface SiteSettings {
  // 站点基本信息
  site: {
    name: string
    description: string
    author: string
    url: string
    logo?: string
    favicon?: string
  }

  // 社交媒体
  social: {
    github?: string
    twitter?: string
    email?: string
    weibo?: string
    zhihu?: string
  }

  // 主题配置
  theme: {
    defaultMode: 'system' | 'light' | 'dark'
    primaryColor: string
    accentColor: string
    fontFamily: string
  }

  // 文章配置
  posts: {
    pageSize: number
    showReadingTime: boolean
    showModifiedDate: boolean
    enableComments: boolean
  }

  // SEO 配置
  seo: {
    robots: string
    ogImage: string
    googleVerification?: string
    baiduVerification?: string
  }

  // 代码高亮配置
  code: {
    theme: 'light' | 'dark' | 'auto'
    showLineNumbers: boolean
    showMacWindow: boolean
  }
}

/**
 * 默认站点配置
 */
export const defaultSettings: SiteSettings = {
  site: {
    name: '知识博客',
    description: '基于 Obsidian 工作流的个人知识博客',
    author: '知识博客',
    url: 'https://example.com',
  },
  social: {
    github: '',
    twitter: '',
    email: '',
    weibo: '',
    zhihu: '',
  },
  theme: {
    defaultMode: 'system',
    primaryColor: '#475569',
    accentColor: '#F1F5F9',
    fontFamily: 'system-ui',
  },
  posts: {
    pageSize: 12,
    showReadingTime: true,
    showModifiedDate: false,
    enableComments: false,
  },
  seo: {
    robots: 'allow',
    ogImage: '/og-image.png',
  },
  code: {
    theme: 'auto',
    showLineNumbers: true,
    showMacWindow: true,
  },
}
