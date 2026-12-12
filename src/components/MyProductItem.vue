<script setup>
import { RouterLink } from 'vue-router'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import SoldConfirm from '@/components/SoldConfirm.vue'
import { formatDate, formatPrice, handleProductImageError } from '@/utils/product.js'
import { ref, watch, nextTick } from 'vue'

const trigger = ref(null)
const props = defineProps({
  product: { type: Object, required: true },
  confirming: Boolean,
})

watch(
  () => props.confirming,
  async (active) => {
    if (!active) {
      await nextTick()
      trigger.value?.focus()
    }
  },
)
defineEmits(['request-sold', 'confirm-sold', 'cancel-sold'])
</script>

<template>
  <li class="mine-item">
    <RouterLink
      :to="`/items/${product.id}`"
      class="product-thumbnail"
      tabindex="-1"
      aria-hidden="true"
    >
      <img
        :key="product.image"
        :src="product.image"
        :alt="product.title"
        @error="handleProductImageError"
      />
    </RouterLink>
    <div class="mine-info">
      <div class="mine-title-line">
        <RouterLink :to="`/items/${product.id}`" class="mine-title" tabindex="-1">{{
          product.title
        }}</RouterLink>
        <ProductStatusBadge :status="product.status" />
      </div>
      <p class="mine-meta">{{ product.category }} · {{ product.condition }}</p>
      <p class="mine-meta">
        {{ product.pickupLocation }} · {{ formatDate(product.createdAt) }} 发布
      </p>
      <p class="mine-price"><span>¥</span>{{ formatPrice(product.price) }}</p>
    </div>
    <div class="mine-actions">
      <RouterLink class="button button-small" :to="`/items/${product.id}`">查看详情</RouterLink>
      <RouterLink
        v-if="!confirming"
        class="button button-small"
        :to="{ name: 'publish', query: { edit: product.id } }"
        :aria-label="`编辑${product.title}`"
      >
        编辑商品
      </RouterLink>
      <button
        ref="trigger"
        v-if="!confirming"
        class="button button-small button-primary"
        type="button"
        :aria-label="
          product.status === 'sold'
            ? '重新上架' + product.title
            : '将' + product.title + '标记为已售'
        "
        @click="$emit('request-sold')"
      >
        {{ product.status === 'sold' ? '重新上架' : '标记已售' }}
      </button>
    </div>
    <SoldConfirm
      v-if="confirming"
      :title="product.title"
      :relist="product.status === 'sold'"
      @confirm="$emit('confirm-sold')"
      @cancel="$emit('cancel-sold')"
    />
  </li>
</template>

<style scoped>
.mine-item {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) auto;
  gap: 24px;
  align-items: center;
  padding: 26px;
  border-bottom: 1px solid var(--color-border);
}
.mine-item:last-child {
  border-bottom: 0;
}
.product-thumbnail {
  display: block;
  border-radius: 12px;
  overflow: hidden;
  background: #edf3ef;
}
.product-thumbnail img {
  width: 132px;
  height: 132px;
  object-fit: cover;
}
.mine-title-line {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.mine-title {
  color: #17332d;
  font-size: 1.125rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}
.mine-meta {
  margin-bottom: 4px;
  color: var(--color-muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}
.mine-price {
  margin: 10px 0 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary);
}
.mine-price span {
  margin-right: 4px;
  font-size: 1rem;
}
.mine-actions {
  display: flex;
  gap: 8px;
}
@media (max-width: 900px) {
  .mine-actions {
    flex-direction: column;
  }
}
@media (max-width: 600px) {
  .mine-item {
    grid-template-columns: 88px minmax(0, 1fr);
    padding: 18px;
    gap: 16px;
    align-items: start;
  }
  .product-thumbnail img {
    width: 88px;
    height: 100px;
  }
  .mine-actions {
    grid-column: 1 / -1;
    flex-direction: row;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
}
</style>
