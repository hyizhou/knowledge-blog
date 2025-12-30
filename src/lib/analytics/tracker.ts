/**
 * 前端访问追踪工具
 * 自动上报页面访问数据
 */

export interface AnalyticsConfig {
  enabled?: boolean
  apiEndpoint?: string
  batchSize?: number
  flushInterval?: number
}

interface PageViewEvent {
  path: string
  title?: string
  timestamp: number
}

class AnalyticsTracker {
  private enabled: boolean
  private apiEndpoint: string
  private batchSize: number
  private flushInterval: number
  private eventQueue: PageViewEvent[] = []
  private flushTimer: ReturnType<typeof setTimeout> | null = null

  constructor(config: AnalyticsConfig = {}) {
    this.enabled = config.enabled ?? true
    this.apiEndpoint = config.apiEndpoint ?? '/api/analytics/track'
    this.batchSize = config.batchSize ?? 10
    this.flushInterval = config.flushInterval ?? 10000 // 10秒

    if (this.enabled && typeof window !== 'undefined') {
      this.startFlushTimer()
    }
  }

  /**
   * 上报页面访问
   */
  trackPageView(path: string, title?: string): void {
    if (!this.enabled || typeof window === 'undefined') {
      return
    }

    const event: PageViewEvent = {
      path,
      title,
      timestamp: Date.now(),
    }

    this.eventQueue.push(event)

    // 达到批次大小时立即发送
    if (this.eventQueue.length >= this.batchSize) {
      this.flush()
    }
  }

  /**
   * 上报自定义事件
   */
  trackEvent(name: string, data?: Record<string, any>): void {
    // 预留自定义事件接口，暂不实现
  }

  /**
   * 立即发送队列中的事件
   */
  private async flush(): Promise<void> {
    if (this.eventQueue.length === 0) {
      return
    }

    const eventsToSend = [...this.eventQueue]
    this.eventQueue = []

    try {
      // 批量发送 (只取最新的一条作为当前访问)
      const latestEvent = eventsToSend[eventsToSend.length - 1]

      await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          path: latestEvent.path,
          title: latestEvent.title,
        }),
        // 使用 keepalive 确保页面卸载时也能发送
        keepalive: true,
      })
    } catch (error) {
      console.error('[Analytics] 发送失败:', error)
      // 失败时将事件放回队列
      this.eventQueue.unshift(...eventsToSend)
    }
  }

  /**
   * 启动定时刷新
   */
  private startFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer)
    }

    this.flushTimer = setInterval(() => {
      this.flush()
    }, this.flushInterval)
  }

  /**
   * 停止追踪并刷新剩余事件
   */
  stop(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer)
      this.flushTimer = null
    }
    this.flush()
  }

  /**
   * 设置启用状态
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }
}

// 创建全局单例
let tracker: AnalyticsTracker | null = null

/**
 * 获取追踪器实例
 */
export function getTracker(config?: AnalyticsConfig): AnalyticsTracker {
  if (!tracker) {
    tracker = new AnalyticsTracker(config)
  }
  return tracker
}

/**
 * 上报页面访问 (快捷方法)
 */
export function trackPageView(path: string, title?: string): void {
  if (tracker) {
    tracker.trackPageView(path, title)
  }
}

/**
 * 页面卸载时调用
 */
export function flushAnalytics(): void {
  if (tracker) {
    tracker.stop()
  }
}
