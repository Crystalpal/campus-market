<script setup>
import FavoriteButton from '@/components/FavoriteButton.vue'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useProductStore } from '../stores/product.js'
import { formatDate, formatPrice, handleProductImageError } from '../utils/product.js'

const route = useRoute()
const store = useProductStore()

const product = computed(() => store.getProductById(route.params.id))
const feedback = ref('')
const contact = ref(null)
watch(product, () => {
  feedback.value = ''
})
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
    <RouterLink class="button back-link" :to="{ name: 'home', query: route.query }"
      >返回商品广场</RouterLink
    >

    <article v-if="product" class="detail-grid">
      <div class="panel product-media">
        <img
          :key="product.image"
          class="product-image"
          :src="product.image"
          :alt="product.title"
          @error="handleProductImageError"
        />
      </div>

      <div class="detail-content">
        <header class="panel detail-section">
          <div class="product-tags">
            <ProductStatusBadge :status="product.status" /><span class="badge">{{
              product.category
            }}</span>
            <span class="badge">{{ product.condition }}</span>
          </div>
          <h1 class="product-title">{{ product.title }}</h1>
          <p class="product-price">¥{{ formatPrice(product.price) }}</p>
          <p class="muted published-at">发布于 {{ formatDate(product.createdAt) }}</p>
          <FavoriteButton :product="product" />
        </header>

        <section class="panel detail-section">
          <h2>商品描述</h2>
          <p class="multiline">{{ product.description }}</p>
        </section>

        <section class="panel detail-section">
          <h2>交易信息</h2>
          <p v-if="product.status === 'sold'" class="muted">该商品已售出。</p>
          <dl class="trade-details">
            <div>
              <dt class="muted">联系方式</dt>
              <dd>
                <span ref="contact" class="multiline">{{ product.contact }}</span>
                <button type="button" class="button button-small" @click="copyContact">
                  复制联系方式
                </button>
                <p role="status">{{ feedback }}</p>
              </dd>
            </div>
            <div>
              <dt class="muted">交易地点</dt>
              <dd class="multiline">{{ product.pickupLocation }}</dd>
            </div>
          </dl>
        </section>
      </div>
    </article>

    <section v-else class="panel empty-state detail-section">
      <h1 class="empty-title">商品不存在或已失效</h1>
    </section>
  </div>
</template>

<style scoped>
.detail-page,
.detail-content,
.detail-section {
  display: grid;
}

.detail-page,
.detail-content {
  gap: 1.25rem;
}

.back-link {
  justify-self: start;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(1rem, 3vw, 2rem);
}

.product-media {
  overflow: hidden;
  padding: 0;
}

.product-image {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: contain;
}

.detail-section {
  gap: 0.75rem;
  min-width: 0;
  padding: clamp(1rem, 3vw, 1.75rem);
  overflow-wrap: anywhere;
}

.product-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detail-section :is(h1, h2, p, dl, dd) {
  margin: 0;
}

.product-title {
  font-size: clamp(1.5rem, 4vw, 2.25rem);
  line-height: 1.25;
}

.product-price {
  font-size: clamp(1.25rem, 3vw, 1.75rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.published-at {
  font-size: 0.875rem;
}

.detail-section h2,
.empty-title {
  font-size: 1.125rem;
}

.trade-details {
  display: grid;
  gap: 0.75rem;
}

.trade-details dt {
  margin-bottom: 0.25rem;
}

.multiline {
  white-space: pre-wrap;
}

@media (max-width: 767px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 767px) {
  .detail-content {
    display: contents;
  }
  .detail-content header {
    grid-row: 1;
  }
  .product-image {
    max-height: 240px;
  }
}
.trade-details dd span {
  user-select: all;
  overflow-wrap: anywhere;
}
.product-price {
  color: var(--color-primary);
}
.detail-section .favorite {
  justify-self: start;
}
.trade-details dd {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
