// 临时类型定义，构建后会被 .content-collections/generated 替代
export interface Post {
  _meta: {
    path: string
    fileName: string
    directory: string
    extension: string
  }
  title: string
  date: Date
  tags: string[]
  draft: boolean
  category?: string
  cover?: string
  description?: string
  math?: boolean
  content: string
  outboundLinks?: string[]
}

export const allPosts: Post[]
