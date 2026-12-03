# 全站浏览器与工程验证记录

日期：2026-12-03
仓库：Crystalpal/campus-market
远程验收提交：aed2e3dfb21df610eb3d107cc0755cdc7efe859a
远程文件树：f9f239dce4ab4744d1d4a8887f3125ae02475f0c
GitHub Actions check：PASS
浏览器：Chromium 1243，生产构建预览，自动化视口模拟

## 原始全站回归

在与远程 dev 文件树 SHA 一致的快照上，10/10 个浏览器场景通过，Store 单元测试 9/9 通过。商品广场、详情、发布、编辑、我的发布共五种页面状态分别在 320、375、768、1280px 检查，共 20/20 个视口组合通过，未见横向溢出。

覆盖项包括搜索和分类组合、排序、详情异常与路由切换、发布/编辑/取消、跨页状态同步、刷新持久化、字段和图片校验、保存失败重试、图片失败回退及无效编辑权限拦截。

本轮记录的异常计数：页面 JavaScript 异常 0、控制台错误 0、HTTP 错误响应 0、请求失败 0。

## 本文档分支的工程检查

本分支在清理已确认无引用的 Vite 示例文件后执行：

- npm ci：通过，新增 256 个包，审计 257 个包，0 个漏洞。
- npm run check：通过；lint、Prettier、Store 测试 9/9 和生产构建通过，46 个模块转换。
- npm audit：通过，0 个漏洞。
- 清理后生产预览冒烟：编辑表单和我的发布两页在 375×812 Chromium 模拟视口可用；编辑表单正确回填；页面异常、控制台错误、HTTP 错误和请求失败均为 0。
- 本次冒烟另生成 edit-mobile-375.png 与 mine-mobile-375.png。此为模拟视口截图，不是实机照片。
- git diff --check 在交付提交前记录；最终命令结果见 PR 描述及 GitHub 检查。

此分支只删除未引用的示例文件并修改交付文档，没有改业务逻辑。原先 10/10 的全站场景是在清理前的同一功能文件树上执行；清理后补做两页浏览器冒烟，没有将其冒充为重新运行 10/10 全站套件。

## 远程基线复建说明

本机 git fetch origin dev 因无法连接 github.com 的 HTTPS 443 端口而失败，本地 dev HEAD 仍为 82c196a33d3b51db38180ded5a17c132ca7e51af。没有将本地 HEAD 声称为已同步。

为复跑验收，通过 GitHub API 读取远程 aed2e3d 的文件内容，在隔离工作树中复建与本地 82c196a 不同的四个文件；四个文件 blob SHA 以及整个 Git tree SHA 都与远程一致。远程提交的 tree SHA 为 f9f239dce4ab4744d1d4a8887f3125ae02475f0c。该内容级验证用于确认测试快照，但不等于本地 Git fetch 或分支更新。

## 页面证据

截图均由 Chromium 生产预览产生，文件位于 screenshots/。桌面截图宽 1280px，手机宽度截图为 Chromium 375px 模拟视口。

| 页面状态 | 桌面                                 | 手机视口                           |
| -------- | ------------------------------------ | ---------------------------------- |
| 商品广场 | screenshots/square-desktop-1280.png  | screenshots/square-mobile-375.png  |
| 商品详情 | screenshots/detail-desktop-1280.png  | screenshots/detail-mobile-375.png  |
| 发布表单 | screenshots/publish-desktop-1280.png | screenshots/publish-mobile-375.png |
| 编辑表单 | screenshots/edit-desktop-1280.png    | screenshots/edit-mobile-375.png    |
| 我的发布 | screenshots/mine-desktop-1280.png    | screenshots/mine-mobile-375.png    |

结构化测试记录见 browser-results.json。
