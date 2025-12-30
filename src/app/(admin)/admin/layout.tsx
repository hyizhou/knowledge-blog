/**
 * 后台管理布局 - 客户端渲染
 * 包含侧边栏导航和主内容区域
 */

'use client'

import { AdminNav } from '@/components/admin/AdminNav'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        {/* 侧边栏 */}
        <AdminNav />
        {/* 主内容区域 */}
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}