/**
 * 链接初始化组件
 * 在应用启动时自动检查并初始化链接关系
 */

'use client'

import { useEffect } from 'react'

export function LinkInitializer() {
  useEffect(() => {
    // 只在客户端执行一次
    const initialized = sessionStorage.getItem('links-initialized')
    if (initialized) return

    // 异步初始化，不阻塞页面渲染
    fetch('/api/admin/init-links')
      .then((res) => res.json())
      .then((data) => {
        if (data.rebuilt) {
          console.log(`✅ 链接自动初始化完成: ${data.processed} 篇文章`)
        }
        sessionStorage.setItem('links-initialized', 'true')
      })
      .catch((err) => {
        console.error('链接初始化失败:', err)
      })
  }, [])

  return null
}
