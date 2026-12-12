# 校园集市 campus-market

校园集市是面向高校学生的二手物品交易课程原型。项目练习一个完整的 Vue 单页应用：学生浏览校园闲置、按条件发现商品、查看交易信息、发布或编辑自己的商品，并在售出后更新状态。第一阶段正式版为 main @ af6afa7。本分支基于 dev @ afa59ad，由组长组织第二轮优化，使用 Codex 辅助实施。

[第二轮架构、验收和真机步骤](docs/UPGRADE.md) · [贡献和 AI 记录](docs/CONTRIBUTIONS.md) · [历史验收](docs/STAGE_ACCEPTANCE.md)

## 项目背景与使用场景

校园内常有教材、数码配件、生活用品和运动器材闲置。原型围绕同校学生之间的本地信息展示与线下约定设计，供课程演示和前端工程练习使用。用户可以在商品广场查找商品，查看商品描述、成色、状态、联系方式和建议交易地点；演示用户也可以发布、编辑、筛选和标记自己的商品。

本项目是纯前端课程原型，没有真实账号认证、后端数据库或在线支付，也不执行真实交易。页面中的用户身份和联系方式为虚构演示数据。

## 功能

- 广场支持在售／已售、关键词、分类和排序组合，详情返回、前进后退及刷新可恢复。URL 参数见第二轮说明。
- 广场和详情可以收藏或取消收藏。我的收藏直接展示商品最新信息，已售商品可继续保留。独立存储键为 campus-market-favorites。
- 详情支持复制演示联系方式，权限拒绝或浏览器缺少接口时可手动复制。自己的已售商品可确认重新上架。

- 商品广场展示全部商品，支持按标题搜索、按分类筛选以及按最新发布、价格升序和降序排序；搜索与分类可以组合使用。
- 商品详情展示图片、标题、价格、分类、成色、描述、发布时间、联系方式、交易地点和在售状态；无效商品 ID 会显示提示，图片加载失败会回退到本地占位图。
- 发布商品提供标题、价格、分类、成色、描述、图片、联系方式和交易地点字段。表单验证必填内容、非负且最多两位小数的价格，以及 JPEG、PNG、WebP 图片类型和 500KB 大小限制。
- 编辑商品通过单独的表单副本回填数据；不存在或非当前演示用户所有的商品会被拦截。取消编辑不更新 Store，保存时保留商品 ID、所有者、创建时间和状态。
- 我的发布列出演示用户的商品和统计，支持全部、在售、已售筛选；标记已售前可确认或取消，确认后其他页面同步更新。
- 图片先在浏览器读取和解码，再以 data URL 保存；读取期间会阻止提交。读取失败、超时、清除、换图和离开页面都会结束当前图片任务。
- localStorage 写入失败时会显示提示并保留当前会话数据，可重试保存。图片加载失败会统一使用本地占位图。

## 页面与路由

| 页面       | 路由                           | 说明                                   |
| ---------- | ------------------------------ | -------------------------------------- |
| 商品广场   | /                              | 搜索、分类筛选、排序和商品卡片         |
| 商品详情   | /items/:id                     | 商品信息、交易信息、状态及无效 ID 提示 |
| 发布与编辑 | /publish、/publish?edit=商品ID | 新建商品或在权限校验后编辑现有商品     |
| 我的发布   | /mine                          | 当前演示用户的商品、状态筛选和标记已售 |
| 我的收藏   | /favorites                     | 收藏列表、状态与取消收藏               |
| 未匹配路由 | 其他路径                       | 404 提示页                             |

以上五个业务页面之外，应用另有一个通配 404 页面。

## 独立业务组件

以下七个 Vue 子组件都在业务页面实际导入并挂载：

| 组件                   | 实际引用                                                  | 职责                                                      |
| ---------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| ProductCard.vue        | HomeView.vue、FavoritesView.vue                           | 显示商品图片、标题、分类、成色、价格和状态，提供详情跳转  |
| ProductFilters.vue     | HomeView.vue                                              | 搜索、分类、状态和排序控件，通过 v-model 将状态传回父页面 |
| MyProductItem.vue      | MyProductsView.vue                                        | 显示单条我的发布记录，提供详情、编辑和标记已售入口        |
| ProductStatusBadge.vue | ProductCard.vue、MyProductItem.vue、ProductDetailView.vue | 在多个业务位置统一呈现在售或已售状态                      |
| SoldConfirm.vue        | MyProductItem.vue                                         | 呈现售出与重新上架的确认和取消，并通过事件通知父组件      |
| FavoriteButton.vue     | ProductCard、ProductDetailView                            | 收藏切换、按压状态与可访问名称                            |
| ProductImageInput.vue  | PublishView                                               | 读取、解码、取消和预览图片                                |

## 技术栈

- Vue 3、Composition API 和单文件组件
- Vite 8 与 Vue 插件
- Vue Router 5，使用 history 路由
- Pinia 4 共享商品状态
- 浏览器 localStorage 本地持久化
- Node.js 内置测试运行器进行 Store 测试
- Oxlint、ESLint、Prettier 和 Vite 生产构建组成工程检查

Node.js 版本需满足 package.json 中的 engines 条件：^22.18.0 或 >=24.12.0。

## 项目结构

    src/
      assets/          全局及基础样式
      components/      七个业务子组件
      data/            演示商品数据
      router/          页面路由
      stores/           Pinia 商品 Store
      utils/            商品校验、价格日期格式化和图片回退
      views/             五个业务页面及 404 页面
      App.vue            公共导航、持久化错误提示和页面容器
      main.js            应用入口
    public/
      images/           本地演示商品图和通用占位图
    tests/              Store 测试
    docs/               交接、验收、贡献和测试证据
    package.json         依赖、脚本和 Node.js 版本要求

## 商品数据结构

Store 中每个商品使用以下字段：

| 字段           | 类型             | 含义                               |
| -------------- | ---------------- | ---------------------------------- |
| id             | string           | 商品唯一标识                       |
| title          | string           | 标题                               |
| price          | number           | 非负价格                           |
| category       | string           | 商品分类                           |
| condition      | string           | 商品成色                           |
| description    | string           | 商品描述                           |
| image          | string           | 本地图片路径、图片 URL 或 data URL |
| contact        | string           | 虚构演示联系方式                   |
| pickupLocation | string           | 建议交易地点                       |
| ownerId        | string           | 演示所有者标识                     |
| status         | available / sold | 在售或已售                         |
| createdAt      | ISO 日期字符串   | 创建时间                           |

## 共享状态与持久化

收藏 Store 只存 ID，通过商品 Store 派生列表。页面通过 useProductStore() 使用同一个 Pinia Store；页面组件不会各自复制商品列表或直接维护持久化数据。新增、编辑和标记已售都更新 Store，Store 监听商品变化并写入 localStorage 的 campus-market-products 键。

首次打开且没有保存数据时载入六件本地演示商品。存储内容会做结构校验，去除无效或重复记录；损坏数据在满足回退规则时恢复演示数据。已保存的空数组仍为空。图片文件由表单转换为 data URL 后保存在当前浏览器中。

演示用户 ID 是 user_001，只用于前端筛选和编辑界面约束，不构成身份验证。数据只在当前浏览器和当前站点源可见，不在设备、用户、端口或不同浏览器之间同步；清除站点存储会删除保存的数据。localStorage 容量有限，不适合大量图片。

## 安装、启动、测试与构建

    npm install
    # 或使用 npm ci 按锁文件进行干净安装
    npm run dev
    npm run check
    npm test
    npm audit
    npm run build
    npm run preview

浏览器回归在单独终端运行，需空闲端口 4319 和非回环 IPv4 网卡。

    npx playwright install chromium
    npm run test:e2e

npm run check 会依次执行 lint、格式检查、Store 测试和生产构建。npm run preview 用于本地预览已构建的 dist。部署 history 路由时，静态服务器需要把未知路径回退到 index.html。

## 小组分工与协作

按项目协作记录，A 完成交互式商品广场（PR #4）；B 完成商品详情与异常状态（PR #7）；C 完成发布、编辑和异步图片处理（PR #6）；D 完成公共工程、Store 与我的发布（PR #3），并对接我的发布编辑入口（PR #8）。工程质量、业务组件整理和依赖安全更新见 PR #5。各 PR 的详细范围与合并提交见 docs/CONTRIBUTIONS.md。

GitHub PR 和提交记录只提供账号及代码事实，不能据此确认成员真实姓名、学号或账号与 A/B/C/D 的现实身份。相关个人信息待组员补充。

协作时从最新 dev 建立独立功能分支，提交范围保持清晰，推送个人分支并创建目标为 dev 的 PR；经组长审核和 CI 检查后再合并。main 不用于日常开发。具体交接接口见 docs/HANDOFF.md。

## 已知限制

- 无真实账号、权限认证、服务端数据库、在线支付、订单或消息能力；编辑权限仅为前端演示约束。
- 数据只保存在单一浏览器源的 localStorage，不支持跨端同步或多用户并发。
- 联系方式和用户数据为虚构演示内容；页面不能用于联系真实卖家或完成交易。
- 图片限 JPEG、PNG、WebP，原文件不超过 500KB；浏览器本地存储容量有限。
- 本项目使用 Chromium 桌面浏览器设置视口尺寸进行自动回归；没有真实手机实机、Safari 或 Firefox 验收记录。
- 使用 history 路由部署时需配置服务器回退到应用入口。

## AI 辅助开发说明

项目开发和本次交付整理使用了 AI 助手辅助代码审阅、实现建议、测试设计与执行记录整理、文档编写和证据归档。AI 生成或修改的内容仍需由项目成员审核。各成员分别使用了哪些 AI 工具、如何使用及个人贡献比例，现有 Git/PR 记录不足以确定，待成员补充。

最终功能验收结果见 docs/FINAL_ACCEPTANCE.md，按时间保留的阶段记录见 docs/STAGE_ACCEPTANCE.md，真实测试材料见 docs/evidence/。
