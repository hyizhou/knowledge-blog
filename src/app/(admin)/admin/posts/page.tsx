/**
 * 后台管理 - 文章页（树形视图）
 */

'use client'

import { useEffect, useState } from 'react'
import { FileText, Trash2, Edit, RefreshCw, Folder, ChevronRight, ChevronDown, Plus, Edit2 } from 'lucide-react'
import { EditorDrawer } from '@/components/admin/EditorDrawer'

interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  title?: string
  date?: string
  draft?: boolean
  tags?: string[]
  children?: FileNode[]
}

function TreeNode({ node, level, onDelete, onRename, onEdit }: {
  node: FileNode
  level: number
  onDelete: (path: string, type: string) => void
  onRename: (path: string, type: string) => void
  onEdit: (path: string) => void
}) {
  const [expanded, setExpanded] = useState(level < 1)
  const hasChildren = (node.children?.length ?? 0) > 0

  return (
    <div className="group">
      {node.type === 'directory' ? (
        <div
          className="flex items-center px-4 py-3 hover:bg-muted/50 transition-colors cursor-pointer border-b border-border/50"
          style={{ paddingLeft: `${level * 20 + 16}px` }}
          onClick={() => setExpanded(!expanded)}
        >
          {hasChildren ? (
            expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 mr-2" />
              : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mr-2" />
          ) : <span className="w-4 mr-2" />}
          <Folder className="w-4 h-4 text-blue-500 shrink-0 mr-3" />
          <span className="text-sm font-medium flex-1">{node.name}</span>
          <span className="text-xs text-muted-foreground">{node.children?.length ?? 0} 项</span>
          <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100">
            <button onClick={e => { e.stopPropagation(); onRename(node.path, node.type) }} className="p-2 hover:bg-background rounded" title="重命名">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={e => { e.stopPropagation(); onDelete(node.path, node.type) }} className="p-2 hover:bg-destructive/10 hover:text-destructive rounded" title="删除">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border/50" style={{ paddingLeft: `${level * 20 + 16}px` }}>
          <span className="w-4 mr-2" />
          <FileText className="w-4 h-4 text-muted-foreground shrink-0 mr-3" />
          <div className="flex-1 min-w-0">
            <span className="text-sm font-medium">{node.title || node.name}</span>
            {node.title && node.title !== node.name && (
              <span className="text-xs text-muted-foreground ml-2">({node.path})</span>
            )}
          </div>
          <div className="w-40 flex gap-1">
            {node.tags?.slice(0, 2).map(tag => (
              <span key={tag} className="text-xs px-2 py-0.5 bg-muted rounded">{tag}</span>
            ))}
            {(node.tags?.length ?? 0) > 2 && <span className="text-xs px-2 py-0.5 bg-muted rounded">+{node.tags!.length - 2}</span>}
          </div>
          <div className="w-24 text-sm text-muted-foreground">
            {node.date ? new Date(node.date).toLocaleDateString('zh-CN') : '-'}
          </div>
          <div className="w-20">
            {node.draft !== undefined && (
              <span className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${
                node.draft
                  ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                  : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
              }`}>
                {node.draft ? '草稿' : '已发布'}
              </span>
            )}
          </div>
          <div className="w-32 flex justify-end gap-1">
            <button onClick={() => onEdit(node.path)} className="p-2 hover:bg-muted rounded" title="编辑">
              <Edit className="w-4 h-4" />
            </button>
            <button onClick={() => onRename(node.path, node.type)} className="p-2 hover:bg-background rounded" title="重命名">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={() => onDelete(node.path, node.type)} className="p-2 hover:bg-destructive/10 hover:text-destructive rounded" title="删除">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {expanded && hasChildren && (
        <>
          {node.children!.map(child => (
            <TreeNode key={child.path} node={child} level={level + 1} onDelete={onDelete} onRename={onRename} onEdit={onEdit} />
          ))}
        </>
      )}
    </div>
  )
}

export default function AdminPosts() {
  const [files, setFiles] = useState<FileNode[]>([])
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingSlug, setEditingSlug] = useState<string | undefined>(undefined)

  const fetchFiles = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/files')
      const data = await res.json()
      setFiles(data.files || [])
    } catch {
      // 静默失败，保持当前数据
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFiles()
    const handleUpdate = () => fetchFiles()
    window.addEventListener('admin-post-updated', handleUpdate)
    return () => window.removeEventListener('admin-post-updated', handleUpdate)
  }, [])

  const openDrawer = (slug?: string) => {
    setEditingSlug(slug)
    setDrawerOpen(true)
  }

  const handleDelete = async (path: string, type: string) => {
    if (!confirm(`确定要删除${type === 'directory' ? '文件夹' : '文件'} "${path}" 吗？`)) return

    try {
      const res = await fetch(`/api/admin/files?path=${encodeURIComponent(path)}&type=${type}`, { method: 'DELETE' })
      if (res.ok) fetchFiles()
    } catch {
      alert('删除失败')
    }
  }

  const handleRename = async (oldPath: string, type: string) => {
    const parts = oldPath.split('/')
    const oldName = parts.pop()!
    const newName = prompt(`重命名 "${oldName}" 为:`, oldName)
    if (!newName || newName === oldName) return

    const newPath = parts.join('/') ? `${parts.join('/')}/${newName}` : newName

    try {
      const res = await fetch('/api/admin/files', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPath, newPath, type }),
      })
      if (res.ok) {
        fetchFiles()
      } else {
        alert('重命名失败')
      }
    } catch {
      alert('重命名失败')
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">文章</h1>
            <p className="text-muted-foreground mt-1">管理 content/blog 目录</p>
          </div>
          <div className="flex gap-3">
            <button onClick={fetchFiles} className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted">
              <RefreshCw className="w-4 h-4" />
              刷新
            </button>
            <button onClick={() => openDrawer()} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90">
              <Plus className="w-4 h-4" />
              新建
            </button>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">加载中...</div>
          ) : files.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">目录为空，创建第一篇文章吧</div>
          ) : (
            <>
              <div className="flex items-center px-6 py-3 bg-muted border-b border-border">
                <div className="flex-1 text-sm font-medium">标题</div>
                <div className="w-40 text-sm font-medium">标签</div>
                <div className="w-24 text-sm font-medium">日期</div>
                <div className="w-20 text-sm font-medium">状态</div>
                <div className="w-32 text-sm font-medium text-right">操作</div>
              </div>
              {files.map(node => (
                <TreeNode key={node.path} node={node} level={0} onDelete={handleDelete} onRename={handleRename} onEdit={openDrawer} />
              ))}
            </>
          )}
        </div>
      </div>

      <EditorDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        initialSlug={editingSlug}
      />
    </>
  )
}
