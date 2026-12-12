<script setup>
import FavoriteButton from './FavoriteButton.vue'
import { useRoute } from 'vue-router'
import { RouterLink } from 'vue-router'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import { formatPrice, handleProductImageError } from '@/utils/product.js'
const route = useRoute()

defineProps({
  product: { type: Object, required: true },
})
</script>

<template>
  <div class="card-wrap">
    <RouterLink
      :to="{
        name: 'product-detail',
        params: { id: product.id },
        query: route.name === 'home' ? route.query : {},
      }"
      class="square-card"
    >
      <img
        :key="product.image"
        :src="product.image"
        alt=""
        class="square-image"
        loading="lazy"
        @error="handleProductImageError"
      />
      <div class="square-card-body">
        <h2>{{ product.title }}</h2>
        <p class="square-meta muted">{{ product.category }} · {{ product.condition }}</p>
        <div class="square-card-footer">
          <span class="square-price">¥{{ formatPrice(product.price) }}</span>
          <ProductStatusBadge :status="product.status" />
        </div>
      </div> </RouterLink
    ><FavoriteButton :product="product" />
  </div>
</template>

<style scoped>
.card-wrap {
  display: flex;
  position: relative;
  min-width: 0;
  width: 100%;
}
.card-wrap .favorite {
  position: absolute;
  right: 10px;
  top: 10px;
  box-shadow: 0 2px 12px #17332d12;
}
@media (max-width: 480px) {
  .card-wrap .favorite {
    right: 4px;
    top: 4px;
    padding: 4px 9px;
    font-size: 12px;
  }
}
.square-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background: var(--color-surface);
  color: inherit;
}

.square-card:hover {
  border-color: var(--color-primary);
  text-decoration: none;
}

.square-card:hover h2 {
  text-decoration: underline;
}

.square-image {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 15px 15px 0 0;
  background: #edf3ef;
  object-fit: contain;
}

.square-card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 16px;
  overflow-wrap: anywhere;
}

.square-card-body h2 {
  margin-bottom: 8px;
  font-size: 1.125rem;
}

.square-meta {
  margin-bottom: 16px;
  font-size: 0.875rem;
}

.square-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
}

.square-price {
  min-width: 0;
  color: var(--color-primary);
  font-size: 1.25rem;
  font-weight: 700;
}

@media (max-width: 480px) {
  .square-card-body {
    padding: 8px;
  }

  .square-card-body h2 {
    font-size: 1rem;
  }
}
</style>
