/**
 * 后台管理 - 设置页面
 * 站点信息配置、主题配置、SEO配置等
 */

'use client'

import { useState, useEffect } from 'react'
import { Save, Globe, Palette, Shield, Code2, MessageSquare } from 'lucide-react'
import type { SiteSettings } from '@/lib/site-settings'
import { defaultSettings } from '@/lib/site-settings'

type TabKey = 'site' | 'theme' | 'seo' | 'code' | 'social'

const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'site', label: '站点信息', icon: <Globe className="w-4 h-4" /> },
  { key: 'theme', label: '主题设置', icon: <Palette className="w-4 h-4" /> },
  { key: 'seo', label: 'SEO 设置', icon: <Shield className="w-4 h-4" /> },
  { key: 'code', label: '代码高亮', icon: <Code2 className="w-4 h-4" /> },
  { key: 'social', label: '社交媒体', icon: <MessageSquare className="w-4 h-4" /> },
]

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState<TabKey>('site')
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 加载设置
  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/settings')
      const data = await res.json()
      if (data.success) {
        setSettings(data.data)
      }
    } catch (error) {
      console.error('加载设置失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 保存设置
  const handleSave = async () => {
    setSaving(true)
    setMessage(null)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })

      const data = await res.json()

      if (data.success) {
        setMessage({ type: 'success', text: '设置已保存' })
      } else {
        setMessage({ type: 'error', text: data.error || '保存失败' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '保存失败，请重试' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  // 更新设置值
  const updateSetting = <K extends keyof SiteSettings>(
    section: K,
    value: SiteSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [section]: value }))
  }

  const updateNestedSetting = <K extends keyof SiteSettings, N extends keyof SiteSettings[K]>(
    section: K,
    key: N,
    value: SiteSettings[K][N]
  ) => {
    setSettings((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: value },
    }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">设置</h1>
          <p className="text-muted-foreground mt-1">配置你的博客站点</p>
        </div>
        <div className="flex items-center gap-4">
          {message && (
            <div
              className={`px-4 py-2 rounded-lg text-sm ${
                message.type === 'success'
                  ? 'bg-green-500/10 text-green-600'
                  : 'bg-red-500/10 text-red-600'
              }`}
            >
              {message.text}
            </div>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : '保存设置'}
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* 侧边标签栏 */}
        <div className="w-48 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-left transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* 设置面板 */}
        <div className="flex-1 bg-card border border-border rounded-xl p-6 max-w-2xl">
          {/* 站点信息 */}
          {activeTab === 'site' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">站点信息</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">站点名称 *</label>
                  <input
                    type="text"
                    value={settings.site.name}
                    onChange={(e) => updateNestedSetting('site', 'name', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">站点描述</label>
                  <textarea
                    value={settings.site.description}
                    onChange={(e) => updateNestedSetting('site', 'description', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px] resize-y"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">作者名称</label>
                  <input
                    type="text"
                    value={settings.site.author}
                    onChange={(e) => updateNestedSetting('site', 'author', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">站点 URL *</label>
                  <input
                    type="url"
                    value={settings.site.url}
                    onChange={(e) => updateNestedSetting('site', 'url', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://example.com"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Logo URL</label>
                    <input
                      type="text"
                      value={settings.site.logo || ''}
                      onChange={(e) => updateNestedSetting('site', 'logo', e.target.value)}
                      className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="/logo.png"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Favicon URL</label>
                    <input
                      type="text"
                      value={settings.site.favicon || ''}
                      onChange={(e) => updateNestedSetting('site', 'favicon', e.target.value)}
                      className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="/favicon.ico"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 主题设置 */}
          {activeTab === 'theme' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">主题设置</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">默认模式</label>
                  <select
                    value={settings.theme.defaultMode}
                    onChange={(e) =>
                      updateNestedSetting('theme', 'defaultMode', e.target.value as 'system' | 'light' | 'dark')
                    }
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="system">跟随系统</option>
                    <option value="light">浅色</option>
                    <option value="dark">深色</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">主色调</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={settings.theme.primaryColor}
                      onChange={(e) => updateNestedSetting('theme', 'primaryColor', e.target.value)}
                      className="w-16 h-10 rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.theme.primaryColor}
                      onChange={(e) => updateNestedSetting('theme', 'primaryColor', e.target.value)}
                      className="flex-1 px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">强调色</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={settings.theme.accentColor}
                      onChange={(e) => updateNestedSetting('theme', 'accentColor', e.target.value)}
                      className="w-16 h-10 rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.theme.accentColor}
                      onChange={(e) => updateNestedSetting('theme', 'accentColor', e.target.value)}
                      className="flex-1 px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">字体</label>
                  <select
                    value={settings.theme.fontFamily}
                    onChange={(e) => updateNestedSetting('theme', 'fontFamily', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="system-ui">系统默认</option>
                    <option value="sans-serif">无衬线</option>
                    <option value="serif">衬线</option>
                    <option value="monospace">等宽</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <h3 className="font-medium">文章设置</h3>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.posts.showReadingTime}
                      onChange={(e) => updateNestedSetting('posts', 'showReadingTime', e.target.checked)}
                      className="w-4 h-4 rounded"
                    />
                    <span>显示阅读时长</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.posts.showModifiedDate}
                      onChange={(e) => updateNestedSetting('posts', 'showModifiedDate', e.target.checked)}
                      className="w-4 h-4 rounded"
                    />
                    <span>显示修改日期</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* SEO 设置 */}
          {activeTab === 'seo' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">SEO 设置</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Robots</label>
                  <select
                    value={settings.seo.robots}
                    onChange={(e) => updateNestedSetting('seo', 'robots', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="allow">允许搜索引擎抓取</option>
                    <option value="disallow">禁止搜索引擎抓取</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">默认 OG 图片</label>
                  <input
                    type="text"
                    value={settings.seo.ogImage}
                    onChange={(e) => updateNestedSetting('seo', 'ogImage', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="/og-image.png"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Google 站点验证</label>
                  <input
                    type="text"
                    value={settings.seo.googleVerification || ''}
                    onChange={(e) => updateNestedSetting('seo', 'googleVerification', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="验证码"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">百度站点验证</label>
                  <input
                    type="text"
                    value={settings.seo.baiduVerification || ''}
                    onChange={(e) => updateNestedSetting('seo', 'baiduVerification', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="验证码"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 代码高亮 */}
          {activeTab === 'code' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">代码高亮设置</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">主题</label>
                  <select
                    value={settings.code.theme}
                    onChange={(e) =>
                      updateNestedSetting('code', 'theme', e.target.value as 'light' | 'dark' | 'auto')
                    }
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="auto">自动</option>
                    <option value="light">浅色</option>
                    <option value="dark">深色</option>
                  </select>
                </div>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.code.showLineNumbers}
                    onChange={(e) => updateNestedSetting('code', 'showLineNumbers', e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <span>显示行号</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.code.showMacWindow}
                    onChange={(e) => updateNestedSetting('code', 'showMacWindow', e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <span>显示 Mac 风格窗口栏</span>
                </label>
              </div>
            </div>
          )}

          {/* 社交媒体 */}
          {activeTab === 'social' && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold">社交媒体</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">GitHub</label>
                  <input
                    type="text"
                    value={settings.social.github || ''}
                    onChange={(e) => updateNestedSetting('social', 'github', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://github.com/username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Twitter / X</label>
                  <input
                    type="text"
                    value={settings.social.twitter || ''}
                    onChange={(e) => updateNestedSetting('social', 'twitter', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://twitter.com/username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">邮箱</label>
                  <input
                    type="email"
                    value={settings.social.email || ''}
                    onChange={(e) => updateNestedSetting('social', 'email', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="example@email.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">微博</label>
                  <input
                    type="text"
                    value={settings.social.weibo || ''}
                    onChange={(e) => updateNestedSetting('social', 'weibo', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://weibo.com/username"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">知乎</label>
                  <input
                    type="text"
                    value={settings.social.zhihu || ''}
                    onChange={(e) => updateNestedSetting('social', 'zhihu', e.target.value)}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="https://zhihu.com/people/username"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
