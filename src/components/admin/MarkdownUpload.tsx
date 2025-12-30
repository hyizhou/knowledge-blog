/**
 * Markdown 上传组件
 * 支持点击选择文件/文件夹
 * 上传历史记录存储在 SQLite 数据库
 */

'use client'

import { useState, useEffect } from 'react'
import { Upload, File, FolderOpen, Check, AlertCircle, X, Clock, ChevronDown } from 'lucide-react'

interface UploadResult {
  type: 'success' | 'error'
  path: string
  message: string
}

interface UploadBatch {
  batch_id: string
  upload_time: string
  total_count: number
  success_count: number
  error_count: number
  files: Array<{
    id: number
    filename: string
    path: string
    title: string | null
    status: string
    error_message: string | null
  }>
}

export function MarkdownUpload() {
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null)
  const [results, setResults] = useState<UploadResult[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [history, setHistory] = useState<UploadBatch[]>([])
  const [showHistory, setShowHistory] = useState(false)

  // 从 API 加载历史记录
  useEffect(() => {
    fetchHistory()
  }, [])

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/admin/upload-history?limit=20')
      if (res.ok) {
        const data = await res.json()
        setHistory(data.history || [])
      }
    } catch {
      // 静默失败
    }
  }

  // 加载历史记录条目
  const loadHistoryItem = (batch: UploadBatch) => {
    const batchResults: UploadResult[] = batch.files.map((file) => ({
      type: (file.status === 'success' ? 'success' : 'error') as 'success' | 'error',
      path: file.path,
      message: file.status === 'success' ? (file.title || '已导入') : (file.error_message || '上传失败'),
    }))
    setResults(batchResults)
    setShowHistory(false)
  }

  // 处理文件上传
  const handleUpload = async (files: FileList) => {
    setIsUploading(true)
    setResults([])
    setProgress({ current: 0, total: files.length })

    const formData = new FormData()
    const fileArray = Array.from(files)

    // 收集文件路径映射
    const filePaths: Record<string, string> = {}

    for (const file of fileArray) {
      formData.append('files', file)
      const path = (file as any).webkitRelativePath || file.name
      filePaths[file.name] = path
    }

    formData.append('paths', JSON.stringify(filePaths))

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('上传失败')
      }

      const data = await response.json()
      const uploadResults = data.results || []
      setResults(uploadResults)

      // 刷新历史记录
      if (uploadResults.length > 0) {
        fetchHistory()
      }
    } catch (error) {
      const errorResult = {
        type: 'error' as const,
        path: '',
        message: '上传失败，请重试',
      }
      setResults([errorResult])
    } finally {
      setIsUploading(false)
      setProgress(null)
    }
  }

  // 处理文件选择
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleUpload(files)
    }
    // 重置 input 以便可以重复选择同一文件
    e.target.value = ''
  }

  // 清空结果
  const clearResults = () => {
    setResults([])
  }

  // 格式化时间
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`

    return date.toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 统计结果
  const stats = {
    total: results.length,
    success: results.filter((r) => r.type === 'success').length,
    error: results.filter((r) => r.type === 'error').length,
  }

  return (
    <div className="space-y-6">
      {/* 上传区域 */}
      <div className="grid grid-cols-2 gap-4">
        <label className="cursor-pointer group">
          <input
            type="file"
            multiple
            accept=".md"
            onChange={handleFileSelect}
            className="hidden"
            disabled={isUploading}
          />
          <div className={`
            relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200
            ${isUploading
              ? 'border-muted opacity-50 cursor-not-allowed'
              : 'border-muted-foreground/25 group-hover:border-primary/50 group-hover:bg-primary/5'
            }
          `}>
            <div className="p-8 flex flex-col items-center justify-center gap-3">
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center transition-colors
                ${isUploading ? 'bg-muted' : 'bg-primary/10 group-hover:bg-primary/20'}
              `}>
                <File className={`w-6 h-6 ${isUploading ? 'text-muted-foreground' : 'text-primary'}`} />
              </div>
              <div className="text-center">
                <p className={`font-medium ${isUploading ? 'text-muted-foreground' : 'group-hover:text-primary'}`}>选择文件</p>
                <p className="text-xs text-muted-foreground mt-1">支持多选 .md 文件</p>
              </div>
            </div>
          </div>
        </label>

        <label className="cursor-pointer group">
          <input
            type="file"
            {...({ webkitdirectory: 'true' } as any)}
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={isUploading}
          />
          <div className={`
            relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200
            ${isUploading
              ? 'border-muted opacity-50 cursor-not-allowed'
              : 'border-muted-foreground/25 group-hover:border-primary/50 group-hover:bg-primary/5'
            }
          `}>
            <div className="p-8 flex flex-col items-center justify-center gap-3">
              <div className={`
                w-12 h-12 rounded-full flex items-center justify-center transition-colors
                ${isUploading ? 'bg-muted' : 'bg-primary/10 group-hover:bg-primary/20'}
              `}>
                <FolderOpen className={`w-6 h-6 ${isUploading ? 'text-muted-foreground' : 'text-primary'}`} />
              </div>
              <div className="text-center">
                <p className={`font-medium ${isUploading ? 'text-muted-foreground' : 'group-hover:text-primary'}`}>选择文件夹</p>
                <p className="text-xs text-muted-foreground mt-1">保留目录结构</p>
              </div>
            </div>
          </div>
        </label>
      </div>

      {/* 上传进度 */}
      {progress && (
        <div className="bg-muted rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium">上传中...</span>
            <span className="text-sm text-muted-foreground">{progress.current} / {progress.total}</span>
          </div>
          <div className="w-full bg-background rounded-full h-2 overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300 ease-out"
              style={{ width: `${(progress.current / progress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* 历史记录 */}
      {history.length > 0 && !results.length && (
        <div className="border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted transition-colors"
          >
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">上传历史</span>
              <span className="text-xs text-muted-foreground">({history.length})</span>
            </div>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showHistory ? 'rotate-180' : ''}`} />
          </button>
          {showHistory && (
            <div className="border-t border-border divide-y divide-border max-h-64 overflow-y-auto">
              {history.map((batch) => (
                <button
                  key={batch.batch_id}
                  onClick={() => loadHistoryItem(batch)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors text-left group"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-sm">
                      <Check className="w-4 h-4 text-green-500" />
                      <span>{batch.success_count}</span>
                    </div>
                    {batch.error_count > 0 && (
                      <div className="flex items-center gap-1 text-sm">
                        <AlertCircle className="w-4 h-4 text-red-500" />
                        <span>{batch.error_count}</span>
                      </div>
                    )}
                    <span className="text-sm text-muted-foreground">· {batch.total_count} 个文件</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatTime(batch.upload_time)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 上传结果 */}
      {results.length > 0 && (
        <div className="border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {stats.error > 0 ? (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                ) : (
                  <Check className="w-4 h-4 text-green-500" />
                )}
                <span className="text-sm font-medium">上传完成</span>
              </div>
              <div className="text-sm text-muted-foreground">
                <span className="text-green-500">{stats.success} 成功</span>
                {stats.error > 0 && <span className="text-red-500 ml-2">/{stats.error} 失败</span>}
              </div>
            </div>
            <button
              onClick={clearResults}
              className="p-1.5 hover:bg-muted rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {results.map((result, index) => (
              <div key={index} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
                {result.type === 'success' ? (
                  <Check className="w-4 h-4 text-green-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{result.path}</p>
                  {result.message && result.message !== result.path && (
                    <p className="text-xs text-muted-foreground truncate">{result.message}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
