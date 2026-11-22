# 校园集市 campus-market

四人小组的校园二手交易 Web 课程项目。使用 Vue 3、Vite、JavaScript、Vue Router、Pinia 和 localStorage；依赖沿用项目原配置，未新增依赖。

## 本次 D 部分交付

- 公共导航、统一布局、手机断点、键盘焦点、404 页面与页面标题。
- 六件 Mock 商品及七张本地 SVG 示意图（含占位图），覆盖多个卖家、分类和在售/已售状态。
- 统一商品 Store：加载校验、发布、修改、已售、查询、持久化和存储失败提示。
- “我的发布”：当前用户商品、状态筛选、统计、详情入口、已售确认与空状态。
- 无修改的规范检查、格式检查、Store 自动测试、构建、CI 和交接文档。

**当前是 D 的工程交接版本。** A 的广场搜索/筛选/排序，B 的商品详情，C 的发布与编辑表单仍待各成员完成；相应页面显示建设中提示。完整的发布到详情联调须在 A/B/C 合入后执行，不能把构建通过视为全站功能完成。

## 在 Windows 上启动

Node.js 版本须满足 `package.json` 的 `engines`：`^22.18.0 || >=24.12.0`。CI 使用 Node 24。安装依赖以已提交的 `package-lock.json` 为准。

```powershell
cd C:\Users\tianyingchen\campus-market
git switch dev
git pull --ff-only origin dev
npm ci
npm run dev
```

浏览器打开终端输出的本地地址。首次克隆时：

```powershell
git clone https://github.com/Crystalpal/campus-market.git
cd campus-market
git switch dev
npm ci
npm run dev
```

D 的 PR 尚未合入 dev 时，要先切到该 PR 的分支才能预览这次交付。

## 常用命令

| 命令                   | 用途                             |
| ---------------------- | -------------------------------- |
| `npm run dev`          | 启动开发服务                     |
| `npm run lint:check`   | Oxlint + ESLint，只检查，不修改  |
| `npm run lint`         | 自动修复可修复的规范问题         |
| `npm run format`       | 统一源码、文档和配置格式         |
| `npm run format:check` | 只检查格式                       |
| `npm test`             | Store 行为测试，无需额外测试依赖 |
| `npm run build`        | 构建到 dist                      |
| `npm run check`        | 顺序执行规范、格式、测试和构建   |
| `npm run preview`      | 本地预览已构建的 dist            |

## 路由与文件

| 路径         | 页面文件                          | 负责成员                  |
| ------------ | --------------------------------- | ------------------------- |
| `/`          | `src/views/HomeView.vue`          | A                         |
| `/items/:id` | `src/views/ProductDetailView.vue` | B                         |
| `/publish`   | `src/views/PublishView.vue`       | C（发布及约定的编辑入口） |
| `/mine`      | `src/views/MyProductsView.vue`    | D                         |
| 其他路径     | `src/views/NotFoundView.vue`      | D                         |

公共文件由 D 维护：`src/App.vue`、`src/assets/base.css`、`src/assets/main.css`、`src/router/index.js`、`src/stores/product.js`、`src/data/mockProducts.js`、`src/utils/product.js` 和工程配置。

## 数据与限制

- 所有页面使用 `useProductStore()`，不要各自创建商品列表，不要各自操作持久化 key。
- 固定演示用户为 `user_001`，通过 `store.currentUserId` 取得；这不是登录系统或权限认证。
- localStorage key：`campus-market-products`。首次访问无记录时加载并保存 Mock；合法旧记录会保留，不会自动补成六件；早期 `/images/book.jpg` 会迁移为本地 SVG。
- 已保存的 `[]` 保持为空；损坏 JSON、错误顶层类型或全部无效的记录回退到 Mock；混合记录会去掉无效/重复项。
- 浏览器禁止存储或存储空间不足时，页面顶部提示未保存，当前会话仍可操作。恢复存储后点击“重试保存”或再次修改即可重试。
- 商品图片可以是本地路径、图片 URL 或图片 data URL；上传表单由 C 处理，须限制体积，localStorage 不适合大图片。Mock 图片均为原创示意图，联系方式均为虚构演示数据。
- 数据仅存在于当前浏览器和当前源，不会在成员、设备、不同端口之间共享；不提供跨标签同步。刷新当前源可以保留数据。
- 本项目无后端、真实账户、订单、支付或真实交易能力。部署 history 路由时，服务器需将未知路径回退到 `index.html`。

仅在演示数据可清除时，可在浏览器开发者工具控制台重置；先导出需要保留的数据：

```js
localStorage.removeItem('campus-market-products')
location.reload()
```

交接接口、分工及 Git/PR 操作见 [docs/HANDOFF.md](docs/HANDOFF.md)。检查结果及待联调项见 [docs/VALIDATION.md](docs/VALIDATION.md)。
