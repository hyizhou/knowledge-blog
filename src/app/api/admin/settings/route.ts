/**
 * 站点设置 API
 * GET: 获取设置
 * POST: 保存设置
 */

import { readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'
import type { SiteSettings } from '@/lib/site-settings'
import { defaultSettings } from '@/lib/site-settings'

const SETTINGS_FILE = join(process.cwd(), 'data', 'settings.json')

/**
 * 确保数据目录存在
 */
async function ensureSettingsFile(): Promise<void> {
  const dataDir = join(process.cwd(), 'data')
  const settingsDir = join(dataDir)

  if (!existsSync(settingsDir)) {
    // 创建 data 目录
    const { mkdir } = await import('fs/promises')
    await mkdir(settingsDir, { recursive: true })
  }

  if (!existsSync(SETTINGS_FILE)) {
    await writeFile(SETTINGS_FILE, JSON.stringify(defaultSettings, null, 2), 'utf-8')
  }
}

/**
 * GET - 获取站点设置
 */
export async function GET() {
  try {
    await ensureSettingsFile()

    const content = await readFile(SETTINGS_FILE, 'utf-8')
    const settings: SiteSettings = JSON.parse(content)

    return Response.json({ success: true, data: settings })
  } catch (error) {
    console.error('读取设置失败:', error)
    return Response.json(
      { success: false, error: '读取设置失败', data: defaultSettings },
      { status: 500 }
    )
  }
}

/**
 * POST - 保存站点设置
 */
export async function POST(request: Request) {
  try {
    const settings: SiteSettings = await request.json()

    // 验证必填字段
    if (!settings.site?.name || !settings.site?.url) {
      return Response.json(
        { success: false, error: '站点名称和 URL 为必填项' },
        { status: 400 }
      )
    }

    await ensureSettingsFile()

    // 保存到文件
    await writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8')

    return Response.json({ success: true, message: '设置已保存' })
  } catch (error) {
    console.error('保存设置失败:', error)
    return Response.json(
      { success: false, error: '保存设置失败' },
      { status: 500 }
    )
  }
}
