import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { Analytics } from '@/components/Analytics'
import { LinkInitializer } from '@/components/LinkInitializer'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: '知识博客',
  description: '基于 Obsidian 工作流的个人知识博客',
  keywords: ['博客', 'Obsidian', '知识管理', 'Markdown'],
  authors: [{ name: '知识博客' }],
  openGraph: {
    title: '知识博客',
    description: '基于 Obsidian 工作流的个人知识博客',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AdminLayout>{children}</AdminLayout>
        <Analytics />
        <LinkInitializer />
      </body>
    </html>
  )
}
