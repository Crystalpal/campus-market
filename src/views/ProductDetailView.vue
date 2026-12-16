<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import ProductCard from '@/components/ProductCard.vue'
import ProductGallery from '@/components/ProductGallery.vue'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import { useHistoryStore } from '@/stores/history.js'
import { useMessagesStore } from '@/stores/messages.js'
import { useProductStore } from '@/stores/product.js'
import {
  formatDate,
  formatPrice,
  formatRelativeTime,
  sellerInitial,
  sellerTone,
} from '@/utils/product.js'

const route = useRoute()
const router = useRouter()
const store = useProductStore()
const messages = useMessagesStore()
const history = useHistoryStore()

const product = computed(() => store.getProductById(route.params.id))
const feedback = ref('')
const contact = ref(null)

watch(
  product,
  (item) => {
    feedback.value = ''
    if (item?.id) history.recordView(item.id)
  },
  { immediate: true },
)

const isOwner = computed(() => product.value?.ownerId === store.currentUserId)
const existingThread = computed(() =>
  product.value ? messages.getThreadByProductId(product.value.id) : null,
)
const sellerName = computed(() => product.value?.sellerName || '同校演示卖家')
const sellerDept = computed(() => product.value?.sellerDept || '校园演示身份')
const sellerListingCount = computed(() =>
  product.value ? store.getProductsByOwner(product.value.ownerId).length : 0,
)
const hasDiscount = computed(
  () =>
    product.value &&
    Number.isFinite(Number(product.value.originalPrice)) &&
    Number(product.value.originalPrice) > Number(product.value.price),
)

const relatedProducts = computed(() => {
  if (!product.value) return []
  const current = product.value
  return store.products
    .filter((item) => item.id !== current.id && item.status !== 'sold')
    .sort((a, b) => {
      const score = (item) =>
        (item.category === current.category ? 2 : 0) +
        (item.campusZone === current.campusZone ? 1 : 0)
      return score(b) - score(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt)
    })
    .slice(0, 4)
})

async function startInquiry() {
  if (!product.value) return
  const thread = messages.openOrCreateThread(product.value)
  if (thread) {
    await router.push({ name: 'messages', query: { thread: thread.id } })
  }
}

async function copyContact() {
  const current = product.value
  try {
    await navigator.clipboard.writeText(current.contact)
    if (current === product.value) feedback.value = '联系方式已复制'
  } catch {
    if (current !== product.value) return
    feedback.value = '请长按或选中文本手动复制'
    const range = document.createRange()
    range.selectNodeContents(contact.value)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
  }
}
</script>

<template>
  <div class="detail-page">
    <div class="detail-topbar">
      <RouterLink class="button button-small back-link" :to="{ name: 'home', query: route.query }">
        <AppIcon name="arrow-left" :size="15" />
        返回商品广场
      </RouterLink>
      <span v-if="product" class="breadcrumb muted">
        {{ product.category }} · {{ product.campusZone }}
      </span>
    </div>

    <template v-if="product">
      <article class="detail-grid">
        <!-- 左侧：实拍相册 + 校内交易安全贴士 -->
        <div class="detail-left">
          <ProductGallery
            :images="product.images"
            :primary-image="product.image"
            :title="product.title"
          />

          <aside class="panel safety-card" aria-label="校内面交提示">
            <div class="safety-head">
              <AppIcon name="shield" :size="17" />
              <strong>校内当面交易建议</strong>
            </div>
            <ul class="safety-list">
              <li>优先约定在图书馆、食堂门口、教学楼大厅等公共区域当面验货。</li>
              <li>教材资料现场核对版次与内页，数码外设建议当场连接设备测试功能。</li>
              <li>本平台为前端课程演示，无在线资金托管；页面卖家资料均为虚构演示。</li>
            </ul>
          </aside>
        </div>

        <!-- 右侧：决策信息、成色、卖家与咨询操作 -->
        <div class="detail-content">
          <header class="panel detail-hero">
            <div class="product-tags">
              <ProductStatusBadge :status="product.status" />
              <span class="badge badge-neutral">{{ product.category }}</span>
              <span class="badge badge-neutral">{{ product.condition }}</span>
              <span v-if="product.negotiable" class="badge badge-accent">可小刀议价</span>
            </div>

            <h1 class="product-title">{{ product.title }}</h1>

            <div class="price-banner">
              <p class="product-price">¥{{ formatPrice(product.price) }}</p>
              <span v-if="hasDiscount" class="origin-price">原价 ¥{{ product.originalPrice }}</span>
              <span v-else-if="product.price === 0" class="free-note">同校免费转赠</span>
            </div>

            <div class="quick-facts">
              <span class="fact-item">
                <AppIcon name="pin" :size="15" />
                {{ product.campusZone }} · {{ product.pickupLocation }}
              </span>
              <span class="fact-item">
                <AppIcon name="clock" :size="15" />
                发布于 {{ formatDate(product.createdAt) }}（{{
                  formatRelativeTime(product.createdAt)
                }}）
              </span>
            </div>

            <p v-if="product.status === 'sold'" class="status-banner sold-banner">
              该商品已售出。你可以继续浏览页面下方的同类校内好物。
            </p>
            <p v-else-if="product.status === 'reserved'" class="status-banner reserved-banner">
              该商品已与同校同学约定面交预留中，可先收藏或发起咨询排队留意。
            </p>

            <div class="hero-actions">
              <template v-if="isOwner">
                <RouterLink
                  class="button button-primary"
                  :to="{ name: 'publish', query: { edit: product.id } }"
                >
                  编辑这件商品
                </RouterLink>
                <RouterLink class="button" to="/mine">管理上下架状态</RouterLink>
              </template>
              <template v-else>
                <button
                  type="button"
                  class="button button-primary"
                  :disabled="product.status === 'sold' && !existingThread"
                  @click="startInquiry"
                >
                  <AppIcon name="message" :size="16" />
                  {{
                    existingThread
                      ? '继续站内咨询'
                      : product.status === 'sold'
                        ? '商品已售出'
                        : '站内咨询 / 约面交'
                  }}
                </button>
              </template>
              <FavoriteButton :product="product" />
            </div>
          </header>

          <!-- 商品描述与使用详情 -->
          <section class="panel detail-section">
            <h2>物品情况与描述</h2>
            <dl v-if="product.usageDetail || product.sellReason" class="context-grid">
              <div v-if="product.usageDetail">
                <dt>实际使用情况</dt>
                <dd>{{ product.usageDetail }}</dd>
              </div>
              <div v-if="product.sellReason">
                <dt>出售原因</dt>
                <dd>{{ product.sellReason }}</dd>
              </div>
            </dl>
            <p class="multiline desc-body">{{ product.description }}</p>
          </section>

          <!-- 卖家信息与线下交易 -->
          <section class="panel detail-section">
            <h2>卖家与面交信息</h2>
            <div class="seller-card">
              <span
                class="seller-avatar"
                :style="{ backgroundColor: sellerTone(product.ownerId) }"
                aria-hidden="true"
              >
                {{ sellerInitial(sellerName) }}
              </span>
              <div class="seller-meta">
                <strong>{{ sellerName }}</strong>
                <span class="muted">{{ sellerDept }} · 累计发布 {{ sellerListingCount }} 件</span>
              </div>
              <span class="demo-tag">演示卖家</span>
            </div>

            <dl class="trade-details">
              <div>
                <dt class="muted">约定自提地点</dt>
                <dd class="multiline">{{ product.campusZone }} · {{ product.pickupLocation }}</dd>
              </div>
              <div>
                <dt class="muted">演示联系方式</dt>
                <dd class="contact-dd">
                  <span ref="contact" class="contact-code multiline">{{ product.contact }}</span>
                  <button type="button" class="button button-small" @click="copyContact">
                    <AppIcon name="copy" :size="14" />
                    复制联系方式
                  </button>
                  <p v-if="feedback" class="copy-feedback" role="status">{{ feedback }}</p>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </article>

      <!-- 同类/同片区推荐 -->
      <section v-if="relatedProducts.length" class="related-section" aria-label="同类好物推荐">
        <div class="related-head">
          <h2>同校同类好物推荐</h2>
          <RouterLink
            class="related-more"
            :to="{ name: 'home', query: { category: product.category } }"
          >
            查看全部{{ product.category }} →
          </RouterLink>
        </div>
        <ul class="square-grid" role="list">
          <li v-for="item in relatedProducts" :key="item.id" class="square-item">
            <ProductCard :product="item" />
          </li>
        </ul>
      </section>
    </template>

    <section v-else class="panel empty-state">
      <h1 class="empty-title">商品不存在或已失效</h1>
      <p>这件商品可能已被移除，或链接中的商品编号有误。</p>
      <RouterLink class="button button-primary" to="/">返回商品广场</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.detail-page {
  display: grid;
  gap: 18px;
}

.detail-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.breadcrumb {
  font-size: 0.84rem;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(16px, 3vw, 28px);
}

.detail-left,
.detail-content {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.detail-hero,
.detail-section {
  display: grid;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.detail-hero :is(h1, p),
.detail-section :is(h2, p, dl, dd) {
  margin: 0;
}

.product-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.product-title {
  font-size: clamp(1.3rem, 2.5vw, 1.75rem);
  line-height: 1.3;
}

.price-banner {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px;
}

.product-price {
  color: var(--color-price);
  font-size: clamp(1.5rem, 3vw, 1.95rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}

.origin-price {
  font-size: 0.88rem;
  color: var(--ink-tertiary);
  text-decoration: line-through;
}

.free-note {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--tone-pine);
}

.quick-facts {
  display: grid;
  gap: 6px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  font-size: 0.86rem;
  color: var(--ink-secondary);
}

.fact-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.status-banner {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  font-size: 0.86rem;
  font-weight: 500;
}

.sold-banner {
  background: var(--tone-sold-bg);
  color: var(--tone-sold-ink);
}

.reserved-banner {
  background: var(--tone-ochre-soft);
  color: var(--tone-ochre);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 4px;
}

.hero-actions .button-primary {
  flex: 1 1 180px;
}

.context-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--bg-warm-tint);
  border: 1px solid #efe3d6;
}

.context-grid dt {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--ink-tertiary);
  margin-bottom: 3px;
}

.context-grid dd {
  font-size: 0.87rem;
  color: var(--ink-primary);
}

.desc-body {
  font-size: 0.94rem;
  line-height: 1.7;
  color: var(--ink-primary);
}

.seller-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
}

.seller-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  color: #fff;
  font-size: 1rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.seller-meta {
  display: grid;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.seller-meta strong {
  font-size: 0.95rem;
}

.seller-meta span {
  font-size: 0.8rem;
}

.demo-tag {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-strong);
  color: var(--ink-secondary);
  white-space: nowrap;
}

.trade-details {
  display: grid;
  gap: 12px;
}

.trade-details dt {
  font-size: 0.8rem;
  margin-bottom: 4px;
}

.contact-dd {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.contact-code {
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 0.88rem;
  user-select: all;
}

.copy-feedback {
  font-size: 0.82rem;
  color: var(--tone-pine);
  font-weight: 600;
}

.safety-card {
  padding: 16px 18px;
  background: var(--bg-warm-tint);
  border-color: #ebe0d2;
}

.safety-head {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 8px;
  color: var(--tone-pine);
  font-size: 0.9rem;
}

.safety-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 5px;
  font-size: 0.82rem;
  color: var(--ink-secondary);
}

.multiline {
  white-space: pre-wrap;
}

.related-section {
  display: grid;
  gap: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--border-subtle);
}

.related-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.related-head h2 {
  margin: 0;
}

.related-more {
  font-size: 0.86rem;
  font-weight: 600;
}

.related-section .square-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

@media (max-width: 920px) {
  .related-section .square-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .detail-left,
  .detail-content {
    display: contents;
  }

  .detail-left > :first-child {
    order: 1;
  }

  .detail-hero {
    order: 2;
  }

  .detail-content > .detail-section:nth-of-type(1) {
    order: 3;
  }

  .detail-content > .detail-section:nth-of-type(2) {
    order: 4;
  }

  .safety-card {
    order: 5;
  }
}

@media (max-width: 560px) {
  .context-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .hero-actions .favorite-button {
    flex: 1 1 110px;
  }
}
</style>
