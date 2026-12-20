# 校园集市 campus-market

面向高校学生的二手物品交易课程原型。学生可以浏览校园闲置、收藏商品、模拟咨询和约定面交，也可以发布、编辑及管理自己的商品。

本项目为纯前端应用。身份、联系方式和卖家回复均为演示数据，没有真实账号认证、后端数据库、支付或在线消息服务。数据仅保存在当前浏览器的站点源中。

## 功能与路由

| 页面       | 路由                           | 功能                                                               |
| ---------- | ------------------------------ | ------------------------------------------------------------------ |
| 商品广场   | /                              | 关键词、分类、片区、价格、议价、状态及校园专题筛选，排序与查询恢复 |
| 商品详情   | /items/:id                     | 图片画廊、交易信息、收藏、复制联系方式及咨询                       |
| 发布与编辑 | /publish、/publish?edit=商品ID | 表单校验、最多四张图片、编辑权限约束及保存重试                     |
| 咨询消息   | /messages?thread=会话ID        | 本地模拟消息、快捷咨询、面交约定                                   |
| 我的收藏   | /favorites                     | 收藏状态筛选和最近浏览                                             |
| 我的发布   | /mine                          | 管理在售、预留、已售和重新上架，管理本地演示数据                   |

未知路由显示 404。广场查询参数可随前进、后退和刷新恢复。图片读取期间禁止提交，失败时保留表单。已售商品可查看历史会话，不能发起新的面交约定。

## 技术与结构

使用 Vue 3、Composition API、Vite、Vue Router、Pinia、JavaScript、响应式 CSS、Git、ESLint、Oxlint、Prettier、Node 测试和 Playwright。

- `src/views/` 包含六个业务视图及 404。
- `src/components/` 包含商品卡、筛选、状态标签、我的商品条目、状态确认、收藏按钮、图片输入、图片画廊和图标组件。
- `src/stores/` 包含商品、收藏、消息和浏览历史四个 Store。
- `src/data/` 保存 30 件演示商品；`public/images/` 保存本地图片。
- `src/utils/` 包含校验、图片回退和存储辅助逻辑。
- `tests/` 包含 Store 测试和浏览器回归；`docs/` 保存历史记录、素材来源和审查报告。

商品 Store 是商品状态的统一来源。收藏和浏览历史按商品 ID 派生展示，消息引用商品 ID。商品、版本、收藏、消息和历史分别使用 localStorage 键。V2 数据保留已有修改，补充演示商品时按 ID 去重。恢复默认数据需要二次确认，并重置关联记录。存储失败时应用提示并保留当前会话数据，商品保存可重试。存储空间有限，清理站点数据会删除本地记录。

## 安装和运行

Node.js 需符合 package.json 的 engines 条件，支持 ^22.18.0 或 >=24.12.0。CI 使用 Node 24。PowerShell 可将 npm 替换为 npm.cmd。

```sh
npm install
npm run dev
npm run check
npm test
npm run build
npm run preview
npm audit
npm audit --omit=dev
```

锁定依赖复现使用 `npm ci`。浏览器测试需要 Chromium、空闲端口 4319 和非回环 IPv4 网卡。

```sh
npx playwright install chromium
npm run test:e2e
```

`npm run check` 执行 lint、格式、单元测试和生产构建。部署 history 路由时，服务器需将未知路径回退到 index.html。

## 课程要求

| 教师要求                       | 实现                                                                 |
| ------------------------------ | -------------------------------------------------------------------- |
| 至少 3 个页面或视图            | 6 个业务视图，另有 404                                               |
| 至少 5 个有意义的 Vue 组件     | 商品卡、筛选、状态标签、商品条目、确认框、收藏按钮、图片输入、画廊等 |
| Vue Router                     | 页面、商品 ID 和查询参数                                             |
| 表单与验证                     | 发布、编辑和面交约定                                                 |
| 列表数据处理                   | 商品派生列表与统计                                                   |
| 搜索、筛选、排序、分页至少两项 | 广场支持搜索、组合筛选和排序                                         |
| 共享状态管理                   | Pinia 的商品、收藏、消息和历史 Store                                 |
| 持久化或 Mock                  | localStorage 和本地演示数据                                          |
| 桌面与手机适配                 | 响应式 CSS，Chromium 模拟视口测试                                    |

## V3 验收与交付

课程报告对应的 [V3 代码发布提交](https://github.com/Crystalpal/campus-market/commit/017484844d3f9b4dcadc36716902cf9e444141c2) 为 `017484844d3f9b4dcadc36716902cf9e444141c2`。本次发布后的提交仅同步交付文档，代码验收基线保持不变。

V3 内置 30 件演示商品和 33 张本地 WebP 配图，其中 6 张为 AI 生成的演示图，27 张为开放许可摄影。20 项单元测试和 23 项 Chromium E2E 测试全部通过。E2E 包含 7 种页面状态在 320、375、768、1280、1440 px 下的 35 组响应式验证。[正式版 GitHub Actions](https://github.com/Crystalpal/campus-market/actions/runs/49864129298) 的 check 和 browser 两项作业均通过。

组长通过 Windows 移动热点连接 HUAWEI Mate 70 Pro+（HarmonyOS 4.3.0），在百度 App 内置浏览器中访问和操作正常。此次真机体验未逐项覆盖自动化用例。Safari、Firefox 和真实系统剪贴板写入成功路径仍未验证。

[素材与许可](docs/V3_ASSETS.md) · [独立工程审查](docs/V3_ENGINEERING_AUDIT.md) · [第三轮设计记录](docs/V3_DESIGN_AND_ACCEPTANCE.md) · [第二轮验收](docs/FINAL_ACCEPTANCE.md)

## 分工与 AI 应用

A（组长，40%）负责商品广场、项目管理、两轮后续优化的组织与验收、课程报告及演示视频制作。B（15%）负责商品详情，C（20%）负责发布与编辑，D（25%）负责公共工程、商品 Store 和我的发布。详见[贡献记录](docs/CONTRIBUTIONS.md)。

项目使用 ChatGPT 辅助需求分析与任务拆解，使用 Codex 辅助实现、代码审查、测试和文档整理，使用 Antigravity / Gemini 辅助 V3 界面设计、交互实现、演示配图和报告排版。团队结合源码、浏览器回归和 CI 结果核验产出，组长负责最终发布决策。

课程报告和演示视频已完成，由组长统一提交 PDF、六分钟以内的演示视频、源码仓库地址和 README。
