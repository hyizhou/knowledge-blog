/**
 * IP 地理位置解析
 * 使用免费的 ip-api.com API
 */

export interface IpGeoInfo {
  country: string
  countryCode: string
  region: string
  regionName: string
  city: string
  isp: string
  org: string
}

// 缓存 (24小时)
const geoCache = new Map<string, { data: IpGeoInfo; expires: number }>()
const CACHE_TTL = 24 * 60 * 60 * 1000 // 24小时

/**
 * 获取客户端 IP 地址
 */
export function getClientIp(request: Request): string {
  // 尝试从各种 header 中获取真实 IP
  const headers = request.headers

  const forwardedFor = headers.get('x-forwarded-for')
  const realIp = headers.get('x-real-ip')
  const cfConnectingIp = headers.get('cf-connecting-ip')

  if (forwardedFor) {
    // 取第一个 IP (客户端 IP)
    return forwardedFor.split(',')[0].trim()
  }

  if (realIp) {
    return realIp
  }

  if (cfConnectingIp) {
    return cfConnectingIp
  }

  // 降级: 返回默认值 (实际部署时应该不会走到这里)
  return '127.0.0.1'
}

/**
 * 解析 IP 地理位置
 */
export async function resolveIpGeo(ip: string): Promise<Partial<IpGeoInfo>> {
  // 跳过本地 IP
  if (isLocalIp(ip)) {
    return { country: '本地', region: '本地', city: '本地' }
  }

  // 检查缓存
  const cached = geoCache.get(ip)
  if (cached && Date.now() < cached.expires) {
    return cached.data
  }

  try {
    // 使用 ip-api.com (免费版，无需 key)
    const response = await fetch(`http://ip-api.com/json/${ip}?lang=zh-CN`)
    if (!response.ok) {
      throw new Error('IP API 请求失败')
    }

    const data = await response.json()

    if (data.status === 'success') {
      const geoInfo: IpGeoInfo = {
        country: data.country,
        countryCode: data.countryCode,
        region: data.regionName,
        regionName: data.regionName,
        city: data.city,
        isp: data.isp,
        org: data.org,
      }

      // 缓存结果
      geoCache.set(ip, {
        data: geoInfo,
        expires: Date.now() + CACHE_TTL,
      })

      return geoInfo
    }

    // API 失败，返回空对象
    return {}
  } catch (error) {
    console.error('IP 地理解析失败:', error)
    return {}
  }
}

/**
 * 判断是否为本地 IP
 */
function isLocalIp(ip: string): boolean {
  const localPatterns = [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[01])\./,
    /^192\.168\./,
    /^::1$/,
    /^localhost$/i,
  ]

  return localPatterns.some((pattern) => pattern.test(ip))
}

/**
 * 清理过期缓存
 */
export function cleanGeoCache(): void {
  const now = Date.now()
  for (const [ip, cached] of geoCache.entries()) {
    if (now >= cached.expires) {
      geoCache.delete(ip)
    }
  }
}
