# 个人知识博客系统

一个支持 **Obsidian 风格双向链接** 的个人知识博客系统，让你可以无缝地将 Obsidian 笔记发布为精美的静态博客。

![Next.js](https://img.shields.io/badge/Next.js-16.1-black?style=flat&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat&logo=typescript)

![首页预览](./img/index.png)

## 核心亮点

### Obsidian 语法支持

| 语法 | 说明 |
|------|------|
| `[[Link]]` | 双向链接，支持别名 `[[Link|别名]]` 和锚点 `[[Link#标题]]` |
| `![[Note]]` | 嵌入笔记内容，支持递归渲染 |
| `==Text==` | 高亮标记 |
| `> [!NOTE]` | Callout 标注框（INFO/TIP/WARNING/ERROR 等） |
| `[^1]` | 脚注引用与定义 |
| `$` / `$$` | 数学公式（KaTeX 渲染） |

### 双向链接系统

- 构建时自动提取文章中的双向链接
- SQLite 持久化存储链接关系
- 反向链接侧边栏，显示引用上下文
- 点击跳转到具体引用位置

## 快速开始

```bash
# 安装依赖
npm install

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local 设置 ADMIN_PASSWORD

# 开发模式
npm run dev

# 构建生产版本
npm run build && npm start
```

访问 http://localhost:3000 查看首页，`/admin` 进入管理后台。

## 功能

- 拖拽上传 Markdown 文件/文件夹
- 在线编辑器（Notion 风格）
- 响应式布局 + 深色/浅色模式
- 全局搜索（支持拼音）
- 访问统计（PV/UV、地域分布）
- SEO 优化（Open Graph、结构化数据、RSS）

## Docker 部署

```bash
docker-compose up -d
```