/**
 * 后台管理 - Markdown 导入页面
 * 支持拖拽上传和点击选择文件/文件夹
 */

'use client'

import Link from 'next/link'
import { MarkdownUpload } from '@/components/admin/MarkdownUpload'

export default function AdminImport() {
  return (
    <div className="space-y-6">
      {/* 返回按钮 + 标题 */}
      <div className="flex items-center gap-4">
        <Link href="/admin" className="p-2 hover:bg-muted rounded-lg transition-colors">
          ← 返回
        </Link>
        <div>
          <h1 className="text-2xl font-semibold">导入笔记</h1>
          <p className="text-muted-foreground mt-1">
            从本地导入 Markdown 笔记到博客
          </p>
        </div>
      </div>

      {/* 上传组件 */}
      <MarkdownUpload />

      {/* 使用说明 */}
      <div className="bg-muted/50 rounded-lg p-6 space-y-4">
        <h2 className="font-semibold">使用说明</h2>

        <div className="space-y-3 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground mb-1">支持的导入方式</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>拖拽文件夹到上传区域</li>
              <li>点击"选择文件"选择单个或多个 .md 文件</li>
              <li>点击"选择文件夹"选择整个文件夹</li>
            </ul>
          </div>

          <div>
            <p className="font-medium text-foreground mb-1">自动处理</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>自动过滤隐藏文件（.obsidian, .DS_Store 等）</li>
              <li>自动补全 Front Matter（缺少 title 时使用文件名）</li>
              <li>保持原有目录结构</li>
              <li>仅导入 .md 文件</li>
            </ul>
          </div>

          <div>
            <p className="font-medium text-foreground mb-1">注意事项</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>同名文件会被覆盖</li>
              <li>导入后需要重新构建才能在前端显示</li>
              <li>建议先在测试环境验证</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
