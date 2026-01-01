-- ============================================
-- 访问统计系统 - 数据库建表脚本
-- ============================================

-- 访问记录表
CREATE TABLE IF NOT EXISTS page_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  -- 访问信息
  path TEXT NOT NULL,              -- 访问路径 (如 /blog/hello-world)
  title TEXT,                       -- 页面标题
  -- 访客信息
  ip TEXT NOT NULL,                 -- IP 地址
  user_agent TEXT,                  -- User-Agent
  referer TEXT,                     -- 来源页面
  -- 地理信息
  country TEXT,                     -- 国家
  region TEXT,                      -- 省份/地区
  city TEXT,                        -- 城市
  -- 时间
  visited_at DATETIME DEFAULT CURRENT_TIMESTAMP  -- 访问时间
);

-- 上传历史表
CREATE TABLE IF NOT EXISTS upload_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,           -- 批次 ID（一次上传的多个文件共享同一个 batch_id）
  filename TEXT NOT NULL,           -- 文件名
  path TEXT NOT NULL,               -- 存储路径
  title TEXT,                       -- 标题（从 front matter 解析）
  size INTEGER,                     -- 文件大小
  upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'success',    -- success / failed
  error_message TEXT
);

-- 文章链接关系表
CREATE TABLE IF NOT EXISTS post_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_slug TEXT NOT NULL,        -- 源文章 slug
  target_slug TEXT NOT NULL,        -- 目标文章 slug（被链接的文章）
  link_type TEXT DEFAULT 'wiki',    -- 链接类型: wiki, embed
  context TEXT,                     -- 引用上下文（链接位置周围的文字）
  link_index INTEGER DEFAULT 0,     -- 链接在源文章中的序号（用于生成唯一锚点）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  -- 唯一约束：同一源文章到同一目标文章的同一类型链接只能有一条记录
  UNIQUE(source_slug, target_slug, link_type, link_index)
);

-- ============================================
-- 索引
-- ============================================

CREATE INDEX IF NOT EXISTS idx_page_views_path ON page_views(path);
CREATE INDEX IF NOT EXISTS idx_page_views_ip ON page_views(ip);
CREATE INDEX IF NOT EXISTS idx_page_views_visited_at ON page_views(visited_at);
CREATE INDEX IF NOT EXISTS idx_upload_history_upload_time ON upload_history(upload_time);
CREATE INDEX IF NOT EXISTS idx_upload_history_batch_id ON upload_history(batch_id);
CREATE INDEX IF NOT EXISTS idx_post_links_source ON post_links(source_slug);
CREATE INDEX IF NOT EXISTS idx_post_links_target ON post_links(target_slug);

-- ============================================
-- 视图
-- ============================================

-- 获取今日访问统计
CREATE VIEW IF NOT EXISTS today_stats AS
SELECT
  COUNT(*) as views,
  COUNT(DISTINCT ip) as visitors
FROM page_views
WHERE DATE(visited_at) = DATE('now');

-- 获取总访问统计
CREATE VIEW IF NOT EXISTS total_stats AS
SELECT
  COUNT(*) as views,
  COUNT(DISTINCT ip) as visitors
FROM page_views;
