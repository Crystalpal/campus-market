# 校园集市 campus-market

四人小组的校园二手交易 Web 课程项目，使用 Vue 3、Vite、Vue Router、Pinia 和 localStorage。

## 当前交付状态

- A 的商品广场已合入 `dev`，支持搜索、分类筛选、价格排序和详情跳转。
- D 的公共工程和「我的发布」已合入 `dev`。已交付公共导航、路由、统一商品 Store、演示数据、状态筛选和标记已售。
- B 的商品详情待正式交付，C 的发布与编辑待正式交付。目前对应路由显示占位页。

## 运行与验证

Node.js 需满足 `package.json` 的 `engines`（`^22.18.0 || >=24.12.0`），CI 使用 Node 24。依赖安装使用已提交的 `package-lock.json`。已有克隆的成员从项目根目录同步 `dev`，首次使用时先克隆仓库。

```powershell
git clone https://github.com/Crystalpal/campus-market.git
cd campus-market
git switch dev
git pull --ff-only origin dev
npm ci
npm run dev
```

打开终端输出的本地地址。用 `npm run check` 运行规范、格式、测试和构建检查。用 `npm run build` 生成 `dist`，再用 `npm run preview` 预览构建产物。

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

## 业务组件

| 组件（`src/components/`） | 引用位置                               | 职责                                                                |
| ------------------------- | -------------------------------------- | ------------------------------------------------------------------- |
| `ProductCard.vue`         | `HomeView.vue`                         | 显示图片、标题、分类、成色和价格，整张卡片可进入详情。              |
| `ProductFilters.vue`      | `HomeView.vue`                         | 通过三个 `v-model` 同步搜索词、分类和排序，重置后把焦点还给搜索框。 |
| `MyProductItem.vue`       | `MyProductsView.vue`                   | 显示单条发布记录，提供详情和标记已售入口，并向页面传递操作事件。    |
| `ProductStatusBadge.vue`  | `ProductCard.vue`、`MyProductItem.vue` | 根据传入状态统一显示「在售」或「已售」。                            |
| `SoldConfirm.vue`         | `MyProductItem.vue`                    | 显示当前商品的确认提示，发出确认或取消事件。                        |

页面从同一个 Pinia Store 读取商品。广场页面负责筛选和排序，我的发布页面收到确认事件后更新 Store。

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

## 待联调

- B、C 正式交付后，联调发布、广场、详情、编辑、已售和刷新持久化流程。
- C 的编辑表单可用后，由 D 对接「我的发布」的编辑入口。

接口约定及分工见 [开发交接](docs/HANDOFF.md)。测试范围及结果见 [阶段性验收](docs/STAGE_ACCEPTANCE.md) 和 [D 的历史验证记录](docs/VALIDATION.md)。
