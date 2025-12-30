/**
 * 访问记录详细列表
 * 支持 Excel 式筛选、排序、分页、导出功能
 * 方便排查问题和数据分析
 */

'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

interface PageView {
  id: number
  path: string
  title: string | null
  ip: string
  user_agent: string | null
  referer: string | null
  country: string | null
  region: string | null
  city: string | null
  visited_at: string
}

interface IpInfo {
  ip: string
  visits: PageView[]
  firstVisit: string
  lastVisit: string
  totalVisits: number
  geo: {
    country?: string
    region?: string
    city?: string
  }
}

interface ApiResponse {
  success: boolean
  data: PageView[] | IpInfo
  total?: number
  filtered?: number
  error?: string
}

// 表格列配置
const COLUMNS = [
  { key: 'visited_at', label: '时间', sortable: true, width: '160px' },
  { key: 'path', label: '页面', sortable: true, width: 'auto' },
  { key: 'ip', label: 'IP地址', sortable: true, width: '140px' },
  { key: 'geo', label: '地理位置', sortable: false, width: '160px' },
  { key: 'device', label: '设备', sortable: false, width: '120px' },
  { key: 'referer', label: '来源', sortable: false, width: '140px' },
] as const

type ColumnKey = typeof COLUMNS[number]['key']

// User-Agent 解析
function parseUserAgent(ua: string | null) {
  if (!ua) return { browser: 'Unknown', os: 'Unknown', device: 'Unknown' }

  let browser = 'Unknown', os = 'Unknown', device = 'Desktop'

  if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome'
  else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari'
  else if (ua.includes('Firefox')) browser = 'Firefox'
  else if (ua.includes('Edg')) browser = 'Edge'

  if (ua.includes('Windows')) os = 'Windows'
  else if (ua.includes('Mac OS')) os = 'macOS'
  else if (ua.includes('Linux')) os = 'Linux'
  else if (ua.includes('Android')) os = 'Android'
  else if (ua.includes('iOS')) os = 'iOS'

  if (ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')) device = 'Mobile'
  else if (ua.includes('Tablet') || ua.includes('iPad')) device = 'Tablet'

  return { browser, os, device }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function truncate(str: string | null, len: number = 50) {
  if (!str) return '-'
  return str.length > len ? str.substring(0, len) + '...' : str
}

export default function AccessRecordsPage() {
  const searchParams = useSearchParams()
  const pathParam = searchParams.get('path')
  const ipParam = searchParams.get('ip')

  const [records, setRecords] = useState<PageView[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalCount, setTotalCount] = useState(0)

  // 筛选状态
  const [filters, setFilters] = useState({
    search: '',
    ipSearch: '',
    startDate: '',
    endDate: '',
    country: '',
    region: '',
    browser: '',
    os: '',
    device: '',
    refererType: '',
  })

  // 排序状态
  const [sortBy, setSortBy] = useState<string>('visited_at')
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC')

  // 分页状态
  const [pageSize, setPageSize] = useState(50)
  const [currentPage, setCurrentPage] = useState(1)

  // IP 详情
  const [selectedIp, setSelectedIp] = useState<string | null>(null)
  const [ipInfo, setIpInfo] = useState<IpInfo | null>(null)

  // 展开/收起筛选
  const [showFilters, setShowFilters] = useState(false)

  // 加载数据
  const loadRecords = async () => {
    setLoading(true)
    setError(null)

    try {
      // 如果是 IP 查询
      if (ipParam) {
        const res = await fetch(`/api/analytics/records?ip=${encodeURIComponent(ipParam)}`)
        const result: ApiResponse = await res.json()
        if (result.success && 'visits' in result.data) {
          setIpInfo(result.data as IpInfo)
          setSelectedIp(ipParam)
        }
        setLoading(false)
        return
      }

      // 构建查询参数
      const params = new URLSearchParams()
      params.set('limit', pageSize.toString())
      params.set('offset', ((currentPage - 1) * pageSize).toString())
      params.set('sortBy', sortBy)
      params.set('sortOrder', sortOrder)

      if (pathParam) params.set('path', pathParam)
      if (filters.search) params.set('search', filters.search)
      if (filters.ipSearch) params.set('ipSearch', filters.ipSearch)
      if (filters.startDate) params.set('startDate', filters.startDate)
      if (filters.endDate) params.set('endDate', filters.endDate)
      if (filters.country) params.set('country', filters.country)
      if (filters.region) params.set('region', filters.region)
      if (filters.browser) params.set('browser', filters.browser)
      if (filters.os) params.set('os', filters.os)
      if (filters.device) params.set('device', filters.device)
      if (filters.refererType) params.set('refererType', filters.refererType)

      const res = await fetch(`/api/analytics/records?${params.toString()}`)
      const result: ApiResponse = await res.json()

      if (result.error) {
        setError(result.error)
      }

      if (result.success) {
        if (Array.isArray(result.data)) {
          setRecords(result.data)
          setTotalCount(result.total || result.data.length)
        }
      }
    } catch (err) {
      console.error('加载失败:', err)
      setError('网络错误，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  // 监听参数变化重新加载
  useEffect(() => {
    loadRecords()
  }, [sortBy, sortOrder, currentPage, pageSize, pathParam, ipParam])

  // 防抖搜索
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentPage === 1) {
        loadRecords()
      } else {
        setCurrentPage(1)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [filters.search, filters.ipSearch, filters.startDate, filters.endDate,
      filters.country, filters.region, filters.browser, filters.os,
      filters.device, filters.refererType])

  // 处理排序
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC')
    } else {
      setSortBy(column)
      setSortOrder('DESC')
    }
  }

  // 获取排序图标
  const getSortIcon = (column: string) => {
    if (sortBy !== column) return '⇅'
    return sortOrder === 'ASC' ? '↑' : '↓'
  }

  // 导出 CSV
  const exportCSV = async () => {
    try {
      // 获取所有数据（不分页）
      const params = new URLSearchParams()
      params.set('limit', '5000')
      params.set('sortBy', sortBy)
      params.set('sortOrder', sortOrder)

      if (filters.search) params.set('search', filters.search)
      if (filters.ipSearch) params.set('ipSearch', filters.ipSearch)
      if (filters.startDate) params.set('startDate', filters.startDate)
      if (filters.endDate) params.set('endDate', filters.endDate)
      if (filters.country) params.set('country', filters.country)
      if (filters.region) params.set('region', filters.region)
      if (filters.browser) params.set('browser', filters.browser)
      if (filters.os) params.set('os', filters.os)
      if (filters.device) params.set('device', filters.device)
      if (filters.refererType) params.set('refererType', filters.refererType)

      const res = await fetch(`/api/analytics/records?${params.toString()}`)
      const result: ApiResponse = await res.json()

      if (result.success && Array.isArray(result.data)) {
        const csv = generateCSV(result.data)
        downloadCSV(csv, `访问记录_${new Date().toISOString().slice(0, 10)}.csv`)
      }
    } catch (err) {
      console.error('导出失败:', err)
    }
  }

  // 生成 CSV
  const generateCSV = (data: PageView[]) => {
    const headers = ['时间', '页面路径', '页面标题', 'IP地址', '国家', '省份', '城市', '浏览器', '操作系统', '设备', '来源']
    const rows = data.map(r => {
      const ua = parseUserAgent(r.user_agent)
      const referer = r.referer ? (r.referer.startsWith('http') ? new URL(r.referer).hostname : r.referer) : '直接访问'
      return [
        r.visited_at,
        r.path,
        r.title || '',
        r.ip,
        r.country || '',
        r.region || '',
        r.city || '',
        ua.browser,
        ua.os,
        ua.device,
        referer,
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
    })
    return [headers.join(','), ...rows].join('\n')
  }

  // 下载 CSV
  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.click()
  }

  // 加载 IP 详情
  const loadIpInfo = async (ip: string) => {
    if (selectedIp === ip) {
      setSelectedIp(null)
      setIpInfo(null)
      return
    }

    setSelectedIp(ip)
    setIpInfo(null)

    try {
      const res = await fetch(`/api/analytics/records?ip=${encodeURIComponent(ip)}`)
      const result: ApiResponse = await res.json()
      if (result.success && 'visits' in result.data) {
        setIpInfo(result.data as IpInfo)
      }
    } catch (err) {
      console.error('加载IP信息失败:', err)
    }
  }

  // 重置筛选
  const resetFilters = () => {
    setFilters({
      search: '',
      ipSearch: '',
      startDate: '',
      endDate: '',
      country: '',
      region: '',
      browser: '',
      os: '',
      device: '',
      refererType: '',
    })
    setCurrentPage(1)
  }

  // 活跃筛选数量
  const activeFilterCount = Object.values(filters).filter(v => v !== '').length

  // 统计数据
  const stats = useMemo(() => ({
    total: totalCount,
    uniqueIps: new Set(records.map(r => r.ip)).size,
    today: records.filter(r => new Date(r.visited_at).toDateString() === new Date().toDateString()).length,
    withGeo: records.filter(r => r.country).length,
  }), [records, totalCount])

  // 总页数
  const totalPages = Math.ceil(totalCount / pageSize)

  if (ipParam) {
    // IP 详情视图
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/analytics/records" className="p-2 hover:bg-muted rounded-lg transition-colors">
            ← 返回
          </Link>
          <div>
            <h1 className="text-2xl font-bold">IP 详情: {ipParam}</h1>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">加载中...</div>
        ) : ipInfo ? (
          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">总访问次数</div>
                <div className="text-xl font-bold">{ipInfo.totalVisits}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">首次访问</div>
                <div className="text-sm">{formatDate(ipInfo.firstVisit)}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">最后访问</div>
                <div className="text-sm">{formatDate(ipInfo.lastVisit)}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">地理位置</div>
                <div className="text-sm">
                  {ipInfo.geo.country || '-'} {ipInfo.geo.region} {ipInfo.geo.city}
                </div>
              </div>
            </div>

            <h3 className="text-sm font-medium">访问历史 ({ipInfo.visits.length})</h3>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {ipInfo.visits.map((visit: PageView) => (
                <div key={visit.id} className="flex items-center gap-4 p-3 rounded bg-muted/30 text-sm hover:bg-muted/50">
                  <span className="text-muted-foreground w-40 shrink-0">{formatDate(visit.visited_at)}</span>
                  <Link href={visit.path} className="flex-1 truncate hover:text-link" target="_blank">
                    {visit.title || visit.path}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">未找到该 IP 的访问记录</div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/analytics" className="p-2 hover:bg-muted rounded-lg transition-colors">
            ← 返回
          </Link>
          <div>
            <h1 className="text-3xl font-bold">访问记录</h1>
            <p className="text-muted-foreground mt-1">
              {pathParam ? `路径: ${pathParam}` : '查看详细的访客访问记录'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 px-3 py-1.5 rounded-lg">
              ⚠️ {error}
            </div>
          )}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors flex items-center gap-2"
          >
            筛选
            {activeFilterCount > 0 && (
              <span className="bg-primary text-primary-foreground text-xs px-1.5 rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>
          <button onClick={exportCSV} className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors">
            导出 CSV
          </button>
          <button onClick={loadRecords} className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors">
            刷新
          </button>
        </div>
      </div>

      {/* 高级筛选面板 */}
      {showFilters && (
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">高级筛选</h3>
            <button onClick={resetFilters} className="text-sm text-muted-foreground hover:text-foreground">
              重置
            </button>
          </div>

          <div className="grid grid-cols-4 gap-4">
            {/* 搜索 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">页面搜索</label>
              <input
                type="text"
                value={filters.search}
                onChange={e => setFilters({ ...filters, search: e.target.value })}
                placeholder="搜索路径或标题..."
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* IP 搜索 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">IP 搜索</label>
              <input
                type="text"
                value={filters.ipSearch}
                onChange={e => setFilters({ ...filters, ipSearch: e.target.value })}
                placeholder="输入 IP 地址..."
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* 开始日期 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">开始日期</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={e => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* 结束日期 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">结束日期</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={e => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* 国家 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">国家</label>
              <input
                type="text"
                value={filters.country}
                onChange={e => setFilters({ ...filters, country: e.target.value })}
                placeholder="如: 中国"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* 省市 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">省市</label>
              <input
                type="text"
                value={filters.region}
                onChange={e => setFilters({ ...filters, region: e.target.value })}
                placeholder="如: 北京"
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              />
            </div>

            {/* 浏览器 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">浏览器</label>
              <select
                value={filters.browser}
                onChange={e => setFilters({ ...filters, browser: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              >
                <option value="">全部</option>
                <option value="Chrome">Chrome</option>
                <option value="Safari">Safari</option>
                <option value="Firefox">Firefox</option>
                <option value="Edge">Edge</option>
              </select>
            </div>

            {/* 操作系统 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">操作系统</label>
              <select
                value={filters.os}
                onChange={e => setFilters({ ...filters, os: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              >
                <option value="">全部</option>
                <option value="Windows">Windows</option>
                <option value="macOS">macOS</option>
                <option value="Linux">Linux</option>
                <option value="Android">Android</option>
                <option value="iOS">iOS</option>
              </select>
            </div>

            {/* 设备类型 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">设备类型</label>
              <select
                value={filters.device}
                onChange={e => setFilters({ ...filters, device: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              >
                <option value="">全部</option>
                <option value="Desktop">桌面端</option>
                <option value="Mobile">移动端</option>
                <option value="Tablet">平板</option>
              </select>
            </div>

            {/* 来源类型 */}
            <div>
              <label className="text-sm text-muted-foreground block mb-1.5">来源类型</label>
              <select
                value={filters.refererType}
                onChange={e => setFilters({ ...filters, refererType: e.target.value })}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background"
              >
                <option value="">全部</option>
                <option value="direct">直接访问</option>
                <option value="search">搜索引擎</option>
                <option value="external">外部链接</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 统计概览 */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-muted-foreground">总记录数</div>
          <div className="text-2xl font-bold">{stats.total.toLocaleString()}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-muted-foreground">独立访客</div>
          <div className="text-2xl font-bold">{stats.uniqueIps}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-muted-foreground">当前页今日</div>
          <div className="text-2xl font-bold">{stats.today}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-sm text-muted-foreground">有地域信息</div>
          <div className="text-2xl font-bold">{stats.withGeo}</div>
        </div>
      </div>

      {/* 数据表格 */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50 sticky top-0">
              <tr>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-left text-sm font-medium ${col.sortable ? 'cursor-pointer hover:bg-muted/70' : ''}`}
                    style={{ width: col.width }}
                    onClick={() => col.sortable && handleSort(col.key)}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      {col.sortable && (
                        <span className="text-muted-foreground">{getSortIcon(col.key)}</span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-muted-foreground">
                    加载中...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-muted-foreground">
                    暂无访问记录
                  </td>
                </tr>
              ) : (
                records.map((record) => {
                  const ua = parseUserAgent(record.user_agent)
                  const isSelected = selectedIp === record.ip

                  return (
                    <tr
                      key={record.id}
                      className={`hover:bg-muted/30 transition-colors ${isSelected ? 'bg-muted/50' : ''}`}
                    >
                      <td className="px-4 py-3 text-sm whitespace-nowrap">{formatDate(record.visited_at)}</td>
                      <td className="px-4 py-3 text-sm max-w-xs">
                        <Link href={record.path} className="text-link hover:underline block truncate" target="_blank">
                          {record.title || record.path}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <button
                          onClick={() => loadIpInfo(record.ip)}
                          className={`font-mono text-xs hover:text-link transition-colors ${
                            isSelected ? 'text-link font-bold' : ''
                          }`}
                        >
                          {record.ip}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        {record.country ? (
                          <span>{record.country} {record.region} {record.city}</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm whitespace-nowrap">
                        <span className="text-muted-foreground">{ua.browser} / {ua.device}</span>
                      </td>
                      <td className="px-4 py-3 text-sm max-w-xs">
                        {record.referer ? (
                          <a href={record.referer} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-link truncate block">
                            {truncate(new URL(record.referer).hostname, 20)}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">直接访问</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 分页控件 */}
      {!loading && records.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            显示第 {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, totalCount)} 条，共 {totalCount} 条
          </div>

          <div className="flex items-center gap-4">
            {/* 每页数量 */}
            <select
              value={pageSize}
              onChange={e => { setPageSize(parseInt(e.target.value)); setCurrentPage(1) }}
              className="px-3 py-1.5 border border-border rounded-lg bg-background text-sm"
            >
              <option value="20">20 条/页</option>
              <option value="50">50 条/页</option>
              <option value="100">100 条/页</option>
              <option value="200">200 条/页</option>
            </select>

            {/* 页码按钮 */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                首页
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                上一页
              </button>

              {/* 页码 */}
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-9 h-9 rounded-lg text-sm ${
                        currentPage === pageNum
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border hover:bg-muted'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}
              </div>

              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                下一页
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-border rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                末页
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IP 详情面板 */}
      {ipInfo && (
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">IP 详情: {ipInfo.ip}</h2>
            <button onClick={() => setSelectedIp(null)} className="text-sm text-muted-foreground hover:text-foreground">
              关闭
            </button>
          </div>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div>
              <div className="text-sm text-muted-foreground">总访问次数</div>
              <div className="text-xl font-bold">{ipInfo.totalVisits}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">首次访问</div>
              <div className="text-sm">{formatDate(ipInfo.firstVisit)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">最后访问</div>
              <div className="text-sm">{formatDate(ipInfo.lastVisit)}</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">地理位置</div>
              <div className="text-sm">
                {ipInfo.geo.country || '-'} {ipInfo.geo.region} {ipInfo.geo.city}
              </div>
            </div>
          </div>
          <h3 className="text-sm font-medium mb-2">访问历史</h3>
          <div className="max-h-60 overflow-y-auto space-y-2">
            {ipInfo.visits.map((visit: PageView) => (
              <div key={visit.id} className="flex items-center gap-4 p-2 rounded bg-muted/30 text-sm">
                <span className="text-muted-foreground w-40">{formatDate(visit.visited_at)}</span>
                <Link href={visit.path} className="flex-1 truncate hover:text-link" target="_blank">
                  {visit.title || visit.path}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
