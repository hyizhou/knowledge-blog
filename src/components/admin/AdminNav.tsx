/**
 * 后台管理侧边栏导航组件
 */

'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  Settings,
  BarChart3,
  LogOut,
} from 'lucide-react'

const navItems = [
  {
    href: '/admin',
    label: '仪表盘',
    icon: LayoutDashboard,
  },
  {
    href: '/admin/analytics',
    label: '访问统计',
    icon: BarChart3,
  },
  {
    href: '/admin/posts',
    label: '文章',
    icon: FileText,
  },
  {
    href: '/admin/editor',
    label: '新建笔记',
    icon: FileText,
  },
  {
    href: '/admin/settings',
    label: '设置',
    icon: Settings,
  },
]

export function AdminNav() {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/admin/login')
  }

  return (
    <aside className="w-64 min-h-screen bg-card border-r border-border">
      <div className="p-6">
        <h1 className="text-xl font-bold">博客后台</h1>
        <p className="text-sm text-muted-foreground mt-1">管理你的内容</p>
      </div>
      <nav className="px-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="absolute bottom-0 left-0 w-64 p-4 border-t border-border space-y-2">
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-destructive transition-colors w-full"
        >
          <LogOut className="w-4 h-4" />
          退出登录
        </button>
        <Link
          href="/"
          className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          返回网站
        </Link>
      </div>
    </aside>
  )
}