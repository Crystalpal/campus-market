<script setup>
import { nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import SoldConfirm from '@/components/SoldConfirm.vue'
import { formatDate, formatPrice, handleProductImageError } from '@/utils/product.js'

const primaryTrigger = ref(null)
const props = defineProps({
  product: { type: Object, required: true },
  confirmAction: { type: String, default: '' }, // '' | 'sold' | 'relist' | 'reserve' | 'cancel-reserve'
})

watch(
  () => props.confirmAction,
  async (active, previous) => {
    if (!active && previous) {
      await nextTick()
      primaryTrigger.value?.focus()
    }
  },
)

defineEmits(['request-action', 'confirm-action', 'cancel-action'])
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
        <RouterLink :to="`/items/${product.id}`" class="mine-title" tabindex="-1">
          {{ product.title }}
        </RouterLink>
        <ProductStatusBadge :status="product.status" />
      </div>
      <p class="mine-meta">
        {{ product.category }} · {{ product.condition }}
        <template v-if="product.negotiable"> · 可小刀</template>
      </p>
      <p class="mine-meta">
        {{ product.campusZone }} · {{ product.pickupLocation }} ·
        {{ formatDate(product.createdAt) }}
        发布
      </p>
      <p class="mine-price"><span>¥</span>{{ formatPrice(product.price) }}</p>
    </div>

    <div class="mine-actions">
      <RouterLink class="button button-small" :to="`/items/${product.id}`">查看详情</RouterLink>
      <RouterLink
        v-if="!confirmAction"
        class="button button-small"
        :to="{ name: 'publish', query: { edit: product.id } }"
        :aria-label="`编辑${product.title}`"
      >
        编辑商品
      </RouterLink>

      <template v-if="!confirmAction">
        <button
          v-if="product.status === 'available'"
          class="button button-small button-subtle"
          type="button"
          :aria-label="`将${product.title}标记为已预留`"
          @click="$emit('request-action', 'reserve')"
        >
          标记预留
        </button>
        <button
          v-else-if="product.status === 'reserved'"
          class="button button-small button-subtle"
          type="button"
          :aria-label="`取消${product.title}的预留`"
          @click="$emit('request-action', 'cancel-reserve')"
        >
          取消预留
        </button>

        <button
          ref="primaryTrigger"
          class="button button-small button-primary"
          type="button"
          :aria-label="
            product.status === 'sold'
              ? '重新上架' + product.title
              : '将' + product.title + '标记为已售'
          "
          @click="$emit('request-action', product.status === 'sold' ? 'relist' : 'sold')"
        >
          {{ product.status === 'sold' ? '重新上架' : '标记已售' }}
        </button>
      </template>
    </div>

    <SoldConfirm
      v-if="confirmAction"
      :title="product.title"
      :action="confirmAction"
      @confirm="$emit('confirm-action')"
      @cancel="$emit('cancel-action')"
    />
  </li>
</template>

<style scoped>
.mine-item {
  display: grid;
  grid-template-columns: 124px minmax(0, 1fr) auto;
  gap: 20px;
  align-items: center;
  padding: 20px 22px;
  border-bottom: 1px solid var(--border-subtle);
}

.mine-item:last-child {
  border-bottom: 0;
}

.product-thumbnail {
  display: block;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: #ece7dd;
  aspect-ratio: 4 / 3;
}

.product-thumbnail img {
  width: 124px;
  height: 93px;
  object-fit: cover;
}

.mine-title-line {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.mine-title {
  color: var(--ink-primary);
  font-size: 1.05rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.mine-title:hover {
  color: var(--color-primary);
}

.mine-meta {
  margin-bottom: 3px;
  color: var(--ink-secondary);
  font-size: 0.84rem;
  overflow-wrap: anywhere;
}

.mine-price {
  margin: 8px 0 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--color-price);
  font-variant-numeric: tabular-nums;
}

.mine-price span {
  margin-right: 1px;
  font-size: 0.92rem;
}

.mine-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

@media (max-width: 960px) {
  .mine-item {
    grid-template-columns: 104px minmax(0, 1fr);
    align-items: start;
  }

  .product-thumbnail img {
    width: 104px;
    height: 78px;
  }

  .mine-actions {
    grid-column: 1 / -1;
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .mine-item {
    grid-template-columns: 84px minmax(0, 1fr);
    padding: 14px;
    gap: 12px;
  }

  .product-thumbnail img {
    width: 84px;
    height: 63px;
  }

  .mine-actions {
    gap: 6px;
  }
}
</style>
