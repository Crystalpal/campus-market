# A / B / C 开发交接

## 1. 文件分工

本交接采用简化分工：A 广场、B 详情、C 发布和编辑表单、D 公共工程及我的发布。D 已实现“我的发布”的查看和已售；C 不要覆盖该文件。若要接入编辑按钮，C 与 D 先约定编辑入口，再由 D 接入口。

| 成员 | 自己的主要文件                                                         | 要实现的功能                                                                 |
| ---- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| A    | `src/views/HomeView.vue`、`src/components/ProductCard.vue`（按需新建） | 从 Store 取数据；列表、搜索、分类、价格排序、状态展示和详情跳转              |
| B    | `src/views/ProductDetailView.vue`                                      | 按路由 id 查商品；图片、描述、价格、联系方式、交易地点、已售状态和不存在提示 |
| C    | `src/views/PublishView.vue`、自己新建的表单组件                        | 发布表单、图片选择、校验、提交、成功反馈及编辑表单                           |
| D    | `src/views/MyProductsView.vue` 和所有公共工程文件                      | 布局导航、路由、数据、Store、持久化、我的发布、规范、整合和构建              |

公共文件有 `App.vue`、`router/index.js`、`stores/product.js`、`data/mockProducts.js`、`utils/product.js`、全局 CSS、package 文件和 lint/CI 配置。需要修改或增加依赖时先沟通，由 D 统一处理。

A/B/C 的页面目前只是占位壳，接手后替换各自页面内容，保留公共导航和 main 容器在 App 中，不要再建一份导航。

## 2. 统一数据结构

```js
{
  id: 'product_001',             // String，Store 生成，不可改
  title: '二手数据结构教材',       // 非空 String
  price: 25,                     // Number，有限且 >= 0，允许免费
  category: '教材书籍',           // 非空 String
  condition: '九成新',            // 非空 String
  description: '教材保存完好',     // 非空 String
  image: '/images/book.svg',      // String，留空则 Store 补占位图
  contact: 'demo_seller_001',     // 非空 String
  pickupLocation: '学校图书馆门口', // 非空 String
  ownerId: 'user_001',            // Store 分配，不可通过 update 改
  status: 'available',            // available 或 sold；已售使用专用方法
  createdAt: '2026-11-14T10:00:00+08:00', // Store 生成，不可改
}
```

从 `src/utils/product.js` 导入 `PRODUCT_CATEGORIES` 和 `PRODUCT_CONDITIONS` 作为分类/成色选项；Store 校验它们是非空文本，保留扩展分类的兼容性。不要另起相近但不同的分类名称。

## 3. Store 接口

```js
import { useProductStore } from '@/stores/product.js'
const store = useProductStore()
```

| 接口                                | 返回和行为                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| `store.products`                    | 全部响应式商品数组，只通过 Store 方法变更商品                                          |
| `store.currentUserId`               | 当前演示用户 id                                                                        |
| `store.getProductById(id)`          | 商品响应式对象；不存在返回 `undefined`                                                 |
| `store.addProduct(input)`           | 校验并返回新商品；自动生成 id、ownerId、status、createdAt；价格转 Number；置于列表开头 |
| `store.updateProduct(id, patch)`    | 返回修改后的商品；不存在返回 `undefined`；只接受可编辑字段，先全量校验再更新           |
| `store.markAsSold(id)`              | 返回已售商品；不存在返回 `undefined`；重复调用安全                                     |
| `store.getProductsByOwner(ownerId)` | 筛出该卖家的商品；在 computed 中调用以保持列表响应                                     |
| `store.persistenceError`            | 保存失败提示，App 已统一显示；为空表示当前最近保存成功                                 |
| `store.saveProducts()`              | 显式重试保存，成功 true，失败 false                                                    |

`addProduct`/`updateProduct` 对不合法输入抛出 `Error`；页面必须 `try/catch` 并展示 `error.message`。新增/修改成功仅说明当前会话已更新，保存失败不会抛出，而是通过 `persistenceError` 告知。该版本是本地演示，不含身份鉴权。

**不要直接解构 `store.products`，不要缓存一次性查询作为页面数据。** 如需解构响应式 state，用 Pinia 的 `storeToRefs(store)`。排序前复制数组，避免广场排序重排全站数据。

### A：列表、筛选与排序

```js
import { computed, ref } from 'vue'
const keyword = ref('')
const visibleProducts = computed(() =>
  store.products
    .filter((product) => product.title.includes(keyword.value.trim()))
    .slice()
    .sort((a, b) => a.price - b.price),
)
```

卡片链接统一为 `/items/${product.id}`。已售仍可进入详情，但要清楚展示状态。分类筛选使用统一字段和值。

### B：跟随路由参数刷新详情

```js
import { computed } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
const product = computed(() => store.getProductById(route.params.id))
```

模板用 `v-if="product"` 包住商品内容，并处理 `undefined`。不要仅在挂载时复制一份商品，否则路由 id 改变或状态更新时无法同步。不要把不存在的商品重定向到随便一件商品。

### C：发布与编辑

```js
try {
  const created = store.addProduct(form)
  if (store.persistenceError) {
    message.value = '商品已添加到当前页面，但尚未保存，请查看顶部提示。'
  } else {
    await router.push(`/items/${created.id}`)
  }
} catch (error) {
  message.value = error.message
}
```

`form` 填写八个可编辑字段：title、price、category、condition、description、image、contact、pickupLocation。可以不传 image，由 Store 补占位图。编辑调用 `store.updateProduct(id, patch)`，同时处理不存在和校验错误。不要在表单直接双向绑定 Store 商品；使用表单副本，提交成功才更新。

图片可通过 FileReader 转为 data URL。校验文件类型和大小、压缩或限制体积，避免大图撑爆 localStorage；不要保存刷新后失效的临时 blob URL。编辑建议使用 `/publish?edit=商品id`，这是待 C 实现的约定；D 后续再加“我的发布”编辑入口，当前尚未实现。

## 4. 公共 UI 和图片

App 已提供 `.container` 和 `<main>`，页面不要再次设置全屏宽高。全局已有 `.page-heading`、`.panel`、`.button`、`.button-primary`、`.muted`、`.badge`、`.badge-sold`、`.notice` 和 `.empty-state`；页面特有样式使用 `<style scoped>`。

可复用 `formatPrice`、`formatDate`、`handleProductImageError`：

```vue
<img :src="product.image" :alt="product.title" @error="handleProductImageError" />
<span>¥{{ formatPrice(product.price) }}</span>
```

本地图片位于 `public/images/`：book、lamp、headphones、keyboard、racket、bike、placeholder，后缀均为 `.svg`，访问路径不带 `public`。使用子路径部署时，用 `import.meta.env.BASE_URL` 拼接路径。

## 5. 开发与 PR 步骤（PowerShell）

先等待 D 的交接 PR 合入 dev。每人使用自己的 GitHub 账号和自己的分支，不要四个人共用分支写文件。

```powershell
git status
git switch dev
git pull --ff-only origin dev
git switch -c feature/product-square
npm ci
npm run dev
```

A 使用 `feature/product-square`，B 使用 `feature/product-detail`，C 使用 `feature/product-publish`。开始前保证工作区干净；有未提交工作时先提交到自己分支，不能强制覆盖。

完成自己的页面后：

```powershell
npm run format
npm run check
git diff
git add src/views/HomeView.vue
git commit -m "feat: implement product square"
git push -u origin feature/product-square
```

示例为 A；B/C 换成自己的文件、分支和提交说明。新建组件也要明确加入，不要误提交 `node_modules`、`dist` 或个人配置。

在 GitHub 仓库点击 **Pull requests → New pull request**，base 选择 `dev`，compare 选择自己的 feature 分支。描述实现内容、检查命令、桌面/手机结果及未完成项，由 D 检查和整合。合入 dev 后再决定何时进入 main。

如果 dev 有新改动，在自己分支合并最新 dev：

```powershell
git fetch origin
git merge origin/dev
```

如有冲突，先看 `git status`，手动确认冲突文件，保留双方需要的修改，删除冲突标记，再 `git add` 和 `git commit`，重新执行 `npm run check`。不要强推或覆盖其他成员提交；不清楚公共文件的冲突时交给 D 协调。

## 6. 全组联调验收（A/B/C 合入之后）

1. 发布一件教材，验证必填、空白、非数字/负数价格、图片选择及失败提示。
2. 广场立即出现；验证搜索、分类、价格排序。
3. 打开详情，检查价格、描述、联系、地点、图片和状态。
4. 查看我的发布，确认新商品只归当前演示用户。
5. 编辑价格/描述，确认广场、详情、我的发布同步。
6. 标记已售，检查三处状态，再刷新确认保留。
7. 测试不存在的商品 id、未知路由、无搜索结果及空列表。
8. 检查 320/375/768/1280px、键盘导航和图片加载失败占位。
9. 新克隆后 `npm ci`、`npm run check`、`npm run dev`，保证没有本机依赖。
