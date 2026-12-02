<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useProductStore } from '../stores/product.js'
import { formatDate, formatPrice, handleProductImageError } from '../utils/product.js'

const route = useRoute()
const store = useProductStore()

const product = computed(() => store.getProductById(route.params.id))
</script>

<template>
  <div class="detail-page">
    <RouterLink class="button back-link" to="/">返回商品广场</RouterLink>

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
            <span class="badge" :class="{ 'badge-sold': product.status === 'sold' }">
              {{ product.status === 'sold' ? '已售' : '在售' }}
            </span>
            <span class="badge">{{ product.category }}</span>
            <span class="badge">{{ product.condition }}</span>
          </div>
          <h1 class="product-title">{{ product.title }}</h1>
          <p class="product-price">¥{{ formatPrice(product.price) }}</p>
          <p class="muted published-at">发布于 {{ formatDate(product.createdAt) }}</p>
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
              <dd class="multiline">{{ product.contact }}</dd>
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
</style>
