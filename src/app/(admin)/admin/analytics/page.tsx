/**
 * 访问统计仪表盘
 * PV/UV 趋势图、热门文章、地域分布、目录分组统计
 * 时间分布、来源统计、设备统计、页面类型、路径分析
 */

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts'

interface HourStats {
  hour: number
  views: number
  visitors: number
}

interface WeekdayStats {
  weekday: number
  weekdayName: string
  views: number
  visitors: number
}

interface SourceStats {
  source: string
  sourceType: 'direct' | 'search' | 'external' | 'internal'
  views: number
  visitors: number
}

interface PageTypeStats {
  pageType: string
  views: number
  visitors: number
}

interface PathFlow {
  fromPath: string | null
  toPath: string
  views: number
}

interface StatsData {
  overview: {
    totalViews: number
    totalVisitors: number
    todayViews: number
    todayVisitors: number
  }
  trend: Array<{ date: string; views: number; visitors: number }>
  topPosts: Array<{ path: string; title: string | null; views: number }>
  geo: {
    country: Record<string, number>
    city: Record<string, number>
  }
  hourStats: HourStats[]
  weekdayStats: WeekdayStats[]
  sourceStats: SourceStats[]
  deviceStats: {
    devices: Record<string, number>
    browsers: Record<string, number>
    os: Record<string, number>
  }
  pageTypeStats: PageTypeStats[]
  pathFlow: PathFlow[]
}

// 默认空数据
const defaultData: StatsData = {
  overview: {
    totalViews: 0,
    totalVisitors: 0,
    todayViews: 0,
    todayVisitors: 0,
  },
  trend: [],
  topPosts: [],
  geo: {
    country: {},
    city: {},
  },
  hourStats: [],
  weekdayStats: [],
  sourceStats: [],
  deviceStats: { devices: {}, browsers: {}, os: {} },
  pageTypeStats: [],
  pathFlow: [],
}

// 图表颜色
const COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

export default function AnalyticsDashboard() {
  const [data, setData] = useState<StatsData>(defaultData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [days, setDays] = useState(30)

  useEffect(() => {
    loadStats()
  }, [days])

  const loadStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/analytics/stats?days=${days}`)
      const result = await res.json()

      if (result.error) {
        setError(result.error)
        console.error('API Error:', result.error, result.details)
      }

      if (result.success) {
        setData(result.data)
      } else {
        setError(result.error || '加载失败')
        setData(defaultData)
      }
    } catch (err) {
      console.error('加载统计数据失败:', err)
      setError('网络错误，请稍后重试')
      setData(defaultData)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}/${date.getDate()}`
  }

  const formatNumber = (num: number) => {
    if (num >= 10000) return (num / 10000).toFixed(1) + 'w'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k'
    return num.toString()
  }

  const getCountryChartData = () => {
    if (!data?.geo.country) return []
    return Object.entries(data.geo.country)
      .map(([name, value]) => ({ name, value }))
      .slice(0, 6)
  }

  const getSourceChartData = () => {
    if (!data?.sourceStats) return []
    return data.sourceStats.slice(0, 6).map(item => ({
      name: item.source,
      value: item.views,
    }))
  }

  const getDeviceChartData = (record: Record<string, number>) => {
    return Object.entries(record).map(([name, value]) => ({ name, value }))
  }

  const getSourceTypeColor = (type: string) => {
    switch (type) {
      case 'direct': return '#8b5cf6'
      case 'search': return '#10b981'
      case 'internal': return '#3b82f6'
      case 'external': return '#f59e0b'
      default: return '#6b7280'
    }
  }

  const truncatePath = (path: string | null, len: number = 30) => {
    if (!path) return '直接访问'
    return path.length > len ? path.substring(0, len) + '...' : path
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
          <h1 className="text-3xl font-bold">访问统计</h1>
          <p className="text-muted-foreground mt-1">查看博客访问数据</p>
        </div>
        <div className="flex items-center gap-3">
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-3 py-1.5 rounded-lg max-w-md">
              <span>⚠️ {error}</span>
              <button onClick={loadStats} className="underline">重试</button>
            </div>
          )}
          <select
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value))}
            className="px-4 py-2 border border-border rounded-lg bg-background"
          >
            <option value="1">今天</option>
            <option value="7">最近 7 天</option>
            <option value="30">最近 30 天</option>
            <option value="90">最近 90 天</option>
            <option value="365">最近一年</option>
          </select>
        </div>
      </div>

      {/* 统计卡片（可点击） */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/admin/analytics/records" className="group">
          <StatCard
            title="总访问量"
            value={formatNumber(data.overview.totalViews)}
            icon="👁️"
            clickable
          />
        </Link>
        <Link href="/admin/analytics/records?view=visitors" className="group">
          <StatCard
            title="独立访客"
            value={formatNumber(data.overview.totalVisitors)}
            icon="👥"
            clickable
          />
        </Link>
        <Link href="/admin/analytics/records?view=today" className="group">
          <StatCard
            title="今日访问"
            value={formatNumber(data.overview.todayViews)}
            icon="📈"
            clickable
          />
        </Link>
        <Link href="/admin/analytics/records?view=today-visitors" className="group">
          <StatCard
            title="今日访客"
            value={formatNumber(data.overview.todayVisitors)}
            icon="🆕"
            clickable
          />
        </Link>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* PV/UV 趋势图 */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
          <h2 className="text-lg font-semibold mb-4">PV/UV 趋势</h2>
          {data.trend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tickFormatter={formatDate} stroke="var(--muted-foreground)" />
                <YAxis stroke="var(--muted-foreground)" />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} labelFormatter={formatDate} />
                <Legend />
                <Line type="monotone" dataKey="views" name="浏览量(PV)" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="visitors" name="访客数(UV)" stroke="#8b5cf6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">暂无趋势数据</div>
          )}
        </div>

        {/* 地域分布（可点击） */}
        <Link href="/admin/analytics/records?view=geo" className="bg-card border border-border rounded-xl p-6 block hover:border-primary/50 transition-colors">
          <h2 className="text-lg font-semibold mb-4">地域分布</h2>
          {Object.keys(data.geo.country).length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={getCountryChartData()} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={5} dataKey="value">
                    {getCountryChartData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {Object.entries(data.geo.country).slice(0, 5).map(([name, count]) => (
                  <div key={name} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{name}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-muted-foreground">暂无地域数据</div>
          )}
        </Link>
      </div>

      {/* 时间分布统计 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 按小时分布 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">24小时访问分布</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {data.hourStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={data.hourStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="hour" tickFormatter={(v) => `${v}:00`} stroke="var(--muted-foreground)" />
                  <YAxis stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} labelFormatter={(v) => `${v}:00 - ${v}:59`} />
                  <Area type="monotone" dataKey="views" name="浏览量" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>

        {/* 按星期分布 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">星期访问分布</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {data.weekdayStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.weekdayStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="weekdayName" stroke="var(--muted-foreground)" />
                  <YAxis stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  <Bar dataKey="views" name="浏览量" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>
      </div>

      {/* 来源统计 + 设备统计 */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* 访问来源 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">访问来源</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {data.sourceStats.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={getSourceChartData()} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                      {getSourceChartData().map((entry, index) => (
                        <Cell key={`source-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-3 space-y-1.5">
                  {data.sourceStats.slice(0, 5).map((item) => (
                    <div key={item.source} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getSourceTypeColor(item.sourceType) }} />
                        {item.source}
                      </span>
                      <span className="font-medium">{formatNumber(item.views)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>

        {/* 设备类型 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">设备类型</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {Object.keys(data.deviceStats.devices).length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={getDeviceChartData(data.deviceStats.devices)} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                      {getDeviceChartData(data.deviceStats.devices).map((entry, index) => (
                        <Cell key={`device-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-3 space-y-1.5">
                  {Object.entries(data.deviceStats.devices).map(([name, count]) => (
                    <div key={name} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{name}</span>
                      <span className="font-medium">{formatNumber(count)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>

        {/* 浏览器 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">浏览器</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {Object.keys(data.deviceStats.browsers).length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={getDeviceChartData(data.deviceStats.browsers)} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                      {getDeviceChartData(data.deviceStats.browsers).map((entry, index) => (
                        <Cell key={`browser-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-3 space-y-1.5">
                  {Object.entries(data.deviceStats.browsers).slice(0, 5).map(([name, count]) => (
                    <div key={name} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{name}</span>
                      <span className="font-medium">{formatNumber(count)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>
      </div>

      {/* 页面类型 + 操作系统 */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 页面类型统计 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">页面类型分布</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {data.pageTypeStats.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.pageTypeStats} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" stroke="var(--muted-foreground)" />
                  <YAxis dataKey="pageType" type="category" width={80} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  <Bar dataKey="views" name="浏览量" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[180px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>

        {/* 操作系统 */}
        <Link href="/admin/analytics/records" className="group block">
          <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">操作系统</h2>
              <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
            </div>
            {Object.keys(data.deviceStats.os).length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={getDeviceChartData(data.deviceStats.os)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" />
                  <YAxis stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                  <Bar dataKey="value" name="数量" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[180px] text-muted-foreground">暂无数据</div>
            )}
          </div>
        </Link>
      </div>

      {/* 访问路径分析 */}
      <Link href="/admin/analytics/records" className="group block">
        <div className="bg-card border border-border rounded-xl p-6 group-hover:border-primary/50 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">用户访问路径 TOP 20</h2>
            <span className="text-xs text-muted-foreground group-hover:text-link">点击查看详情 →</span>
          </div>
        {data.pathFlow.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-2 text-left text-sm font-medium text-muted-foreground">来源页面</th>
                  <th className="px-4 py-2 text-left text-sm font-medium text-muted-foreground">目标页面</th>
                  <th className="px-4 py-2 text-right text-sm font-medium text-muted-foreground">访问次数</th>
                  <th className="px-4 py-2 text-right text-sm font-medium text-muted-foreground">占比</th>
                </tr>
              </thead>
              <tbody>
                {data.pathFlow.map((flow, index) => {
                  const totalViews = data.pathFlow.reduce((sum, f) => sum + f.views, 0)
                  const percent = totalViews > 0 ? ((flow.views / totalViews) * 100).toFixed(1) : '0'
                  return (
                    <tr key={index} className="border-b border-border hover:bg-muted/30">
                      <td className="px-4 py-2 text-sm font-mono text-muted-foreground">{truncatePath(flow.fromPath)}</td>
                      <td className="px-4 py-2 text-sm">
                        <Link href={flow.toPath} className="text-link hover:underline" target="_blank">
                          {truncatePath(flow.toPath, 40)}
                        </Link>
                      </td>
                      <td className="px-4 py-2 text-sm text-right font-medium">{flow.views}</td>
                      <td className="px-4 py-2 text-sm text-right text-muted-foreground">{percent}%</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex items-center justify-center h-32 text-muted-foreground">暂无路径数据</div>
        )}
        </div>
      </Link>

      {/* 热门文章 */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">热门文章 TOP 10</h2>
          <Link href="/admin/analytics/records?view=posts" className="text-sm text-link hover:underline">
            查看全部 →
          </Link>
        </div>
        {data.topPosts.length > 0 ? (
          <div className="space-y-3">
            {data.topPosts.map((post, index) => (
              <Link key={post.path} href={`/admin/analytics/records?path=${encodeURIComponent(post.path)}`} className="block">
                <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                    {index + 1}
                  </div>
                  <span className="flex-1 truncate text-sm">{post.title || post.path}</span>
                  <span className="text-sm text-muted-foreground">{formatNumber(post.views)} 次访问</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-32 text-muted-foreground">暂无热门文章数据</div>
        )}
      </div>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon,
  clickable = false,
}: {
  title: string
  value: string
  icon: string
  clickable?: boolean
}) {
  return (
    <div className={`bg-card border border-border rounded-xl p-4 ${clickable ? 'group-hover:border-primary/50 transition-colors' : ''}`}>
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <div className="flex-1">
          <div className="text-sm text-muted-foreground">{title}</div>
          <div className="text-2xl font-bold">{value}</div>
        </div>
        {clickable && <span className="text-muted-foreground group-hover:text-foreground">→</span>}
      </div>
    </div>
  )
}
