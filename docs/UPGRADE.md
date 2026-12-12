# 校园集市第二轮升级与复现说明

2026-12-12。基线 dev afa59adeb7bf75d9a56e3e58ffd82e43cdccbde6 与 main af6afa7e4b8ff16944eba14846731bab3a9e24bb 共用文件树 04446fa9a67443fe9f85dd525b3d9a69723b7090。本地 Git HTTPS 443 不通，使用独立工作树恢复该快照，通过 GitHub API 从准确的 dev 提交创建分支。应用与测试树 491467ccf9bd9d51e4144d65287c26bcc9041f89 与提交 33e9202 一致。

## 使用与架构

```mermaid
flowchart TD
  R[Vue Router] --> H[广场与筛选]
  R --> D[详情]
  R --> P[发布与编辑]
  R --> M[我的发布]
  R --> F[我的收藏]
  H --> Card[ProductCard]
  F --> Card
  Card --> Btn[FavoriteButton]
  D --> Btn
  Btn --> Fav[收藏 Store]
  Fav -->|按 ID 查询| S[商品 Store]
  P <-->|图片与处理状态| I[ProductImageInput]
  P --> S
  M -->|确认售出或上架| S
  D --> S
  H --> S
  S --> L[localStorage]
  Fav --> L
```

五个业务页面，发布与编辑共用 PublishView，另有 404。七个独立业务子组件及其引用见 [README](../README.md)。商品 Store 提供 addProduct、updateProduct、markAsSold、relistProduct。收藏 Store 以 has、toggle、items 和 save 管理去重 ID、最新实体派生和失败重试。两组数据分别写入 campus-market-products、campus-market-favorites。上传子组件用 v-model 传图，用 v-model:processing 传处理状态，换图、清除、超时和卸载令旧令牌失效。表单保留独立副本，校验失败聚焦首个错误项。

广场以路由查询为筛选来源。keyword 是标题子串，category 为已有分类，status 取 available 或 sold，sort 取 newest、price-asc、price-desc。默认全部、最新，重复或无效枚举回退。输入用 replace 避免逐字追加历史，详情链接携带 query，重置清空 query。例：/?status=available&sort=price-asc。

## 安装与验证

使用 Node 24.12+ 或 package.json 支持的版本。首次 npm install，锁定复现用 npm ci。npm run dev 启动，npm run build 构建，npm run preview 预览。npm run check 包含 lint、格式、Store 和构建。安装浏览器后执行回归：

```sh
npx playwright install chromium
npm run test:e2e
npm audit
npm audit --omit=dev
git diff --check
```

Playwright 1.61.1 自动构建并在 4319 启动预览，使用独立上下文。需要一个可用非回环 IPv4 地址。失败时查看 test-results 中的截图与 trace，可用 npx playwright show-trace 打开 trace.zip。GitHub Actions 在 Ubuntu 用 Node 24 安装浏览器与系统依赖，失败时上传诊断产物。

| 验证         | 结果                                                                                                                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 安装与自动化 | Windows，Node 26.13.1、npm 11.20.0。npm ci 安装 259 个包，12/12 单元测试通过，保留原 9 项。独立目录 npm install、开发服务加载 6 件商品、生产构建通过                                                      |
| 依赖与扫描   | minimatch 11.0.8 → 11.0.12，开发和生产审计均为 0。Store 专用 Vite SSR 服务关闭无关客户端依赖发现，原先的别名预扫描告警消失                                                                                |
| 浏览器       | [升级版首轮 16 项执行记录](evidence/upgrade/chromium.txt)。两种 HTTP 地址均验证带图发布、取消、编辑、刷新和收藏更新。非回环地址断言 isSecureContext 为 false。使用原生 UUID 或随机字节生成 v4，并检查冲突 |
| 关键异常     | 损坏图片、旧分类成色、迟到回调、解码超时、换图、卸载、处理中提交及重试、存储失败和非法路由。剪贴板成功与拒绝采用接口模拟，未写入真实系统剪贴板                                                            |
| 视口         | 六种状态 × 320、375、768、1280px，共 24 组通过。检查页面宽度、按钮和标题边界、图片解码、页面异常、控制台错误与 HTTP 错误。桌面和手机宽度截图已人工对照                                                    |

## PR #11 收尾回归

PR #11 审核收尾基于 `364bbd57c27897afefd1ec98ded57419d6d2541d`。我的发布随图片地址重建图片节点，连续坏图仍会应用占位。非回环 IPv4 HTTP 由真实 Chromium 验证 Clipboard API 缺失，点击后显示手动复制提示、选中联系方式且不报成功，无页面异常。模拟成功与权限拒绝用例保留。浏览器 17/17、Store 12/12、布局 24/24，全量和生产依赖审计均为 0。

[收尾执行记录](evidence/upgrade/final-review-chromium.txt)

## 界面对比

旧版手机详情大图在前，新版优先显示价格、状态和收藏。桌面表单改为双列，发布管理增加上架确认。下图按左旧右新排列。

[桌面广场对比](evidence/upgrade/comparison-1280.jpg) · [手机宽度广场对比](evidence/upgrade/comparison-375.jpg) · [原版五种状态](evidence/screenshots/)

| 页面     | 桌面                                        | 模拟手机宽度                              |
| -------- | ------------------------------------------- | ----------------------------------------- |
| 广场     | [1280](evidence/upgrade/square-1280.png)    | [375](evidence/upgrade/square-375.png)    |
| 详情     | [1280](evidence/upgrade/detail-1280.png)    | [375](evidence/upgrade/detail-375.png)    |
| 发布     | [1280](evidence/upgrade/publish-1280.png)   | [375](evidence/upgrade/publish-375.png)   |
| 编辑     | [1280](evidence/upgrade/edit-1280.png)      | [375](evidence/upgrade/edit-375.png)      |
| 我的发布 | [1280](evidence/upgrade/mine-1280.png)      | [375](evidence/upgrade/mine-375.png)      |
| 我的收藏 | [1280](evidence/upgrade/favorites-1280.png) | [375](evidence/upgrade/favorites-375.png) |

## 课程要求与证据

按教师 PPT 第 8 页原文核对。项目额外实现的收藏、重新上架和 E2E 属于本项目的扩展。

| 教师最低功能要求                        | 当前候选版证据                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1. 至少 3 个页面或视图。                | 5 个业务页面，发布与编辑共用一个页面，另有 404。                                                     |
| 2. 至少 5 个有实际意义的 Vue 组件。     | 7 个实际挂载的业务子组件，含商品卡、筛选控件、状态标签、个人商品条目、状态确认、收藏按钮和图片输入。 |
| 3. 使用 Vue Router 实现页面切换。       | 广场、详情、发布与编辑、我的发布和我的收藏由 Router 管理，详情支持参数，筛选支持查询恢复。           |
| 4. 至少包含一个表单和表单验证。         | 发布与编辑验证必填、价格、图片，错误关联字段并定位焦点。                                             |
| 5. 至少包含一个列表数据处理功能。       | 广场派生商品列表并排序，我的发布派生状态统计。                                                       |
| 6. 搜索、筛选、排序、分页中至少两项。   | 广场支持标题搜索、分类与状态筛选、价格和时间排序，共三项。                                           |
| 7. 至少使用一次共享状态管理。           | Pinia 商品 Store 和收藏 Store 在多个页面共享。                                                       |
| 8. 至少实现一次数据持久化或 Mock 数据。 | 内置 Mock 商品，两组 localStorage 键保存商品和收藏。                                                 |
| 9. 适配桌面端和手机端。                 | CSS 响应式布局，六种业务状态在四个 Chromium 视口共 24 组通过，手机实机待验。                         |

指定技术为 Vue 3、Vite、Vue Router、Pinia 或其他状态管理、JavaScript 或 TypeScript、CSS 响应式布局、Git、ESLint 和 Prettier。项目分别使用 Vue 3、Vite、Vue Router、Pinia、JavaScript、CSS、Git、ESLint 和 Prettier。教师指定的 `npm install`、`npm run dev`、`npm run build` 已在升级版独立目录实际执行。

| 评分维度      | 复核重点                                      |
| ------------- | --------------------------------------------- |
| 需求与功能 15 | 买家发现、收藏和联系，卖家发布到重新上架      |
| 框架与架构 15 | Vue Router 查询、Pinia 派生关系、上传组件边界 |
| 数据与交互 10 | 兼容 ID、任务取消、失败恢复与刷新             |
| UI 与体验 5   | 绿色主题、手机摘要、焦点恢复、可访问名称      |
| 工程与测试 5  | 锁文件、CI、单测、浏览器脚本和双端证据        |

## 组长真机验收步骤

1. 同一可信 Wi-Fi 下执行 npm run build，再执行 npm run preview -- --host 0.0.0.0。手机输入终端显示的 Network 地址，确认路由刷新正常。若连接失败检查网络隔离和主机端口权限。
2. 在 iOS Safari 和 Android Chrome 各选择一张不超过 500KB 的 JPEG、PNG 或 WebP，使用虚构联系方式发布。确认详情、收藏、编辑、标记已售、重新上架及刷新后数据一致。
3. 检查超限图片、取消选择、手动复制回退、软键盘遮挡和横竖屏。记录设备、版本、访问协议与异常截图。结束后关闭预览。
4. 每个站点源和设备独立存储，现场沿用同一地址。真实手机、真实存储耗尽和跨设备通信未验证。本项目为纯前端演示，身份约束由界面提供。

## 正式提交材料

组长统一提交六分钟以内的演示视频、项目报告 PDF、GitHub 或 Gitee 源码地址和 README。PDF 使用“小组序号-小组长姓名-项目名称.pdf”命名。README 需包含环境、安装及运行说明。报告须客观记录成员具体分工及工作占比。截止日期为 2027 年 1 月 4 日。课程取消公开展示，统一录制视频。

仍待完成或确认的事项包括手机实机验证、真实系统剪贴板成功写入、成员姓名和学号、工作占比、个人 AI 使用与复核细节、本地 Git 同步，以及视频、PDF 和教师的源码访问权限。
