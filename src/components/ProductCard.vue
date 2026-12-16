<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import {
  formatPrice,
  formatRelativeTime,
  handleProductImageError,
  sellerInitial,
  sellerTone,
} from '@/utils/product.js'

const route = useRoute()

const props = defineProps({
  product: { type: Object, required: true },
  eager: { type: Boolean, default: false },
})

const photoCount = computed(() =>
  Array.isArray(props.product.images) ? props.product.images.length : 1,
)

const isSold = computed(() => props.product.status === 'sold')
const isReserved = computed(() => props.product.status === 'reserved')
const displaySeller = computed(() => props.product.sellerName || '同校同学')
const avatarBg = computed(() => sellerTone(props.product.ownerId))
const hasDiscount = computed(
  () =>
    Number.isFinite(Number(props.product.originalPrice)) &&
    Number(props.product.originalPrice) > Number(props.product.price),
)
</script>

<template>
  <article class="card-wrap" :class="{ 'is-sold': isSold }">
    <RouterLink
      :to="{
        name: 'product-detail',
        params: { id: product.id },
        query: route.name === 'home' ? route.query : {},
      }"
      class="square-card"
    >
      <div class="media-stage">
        <img
          :key="product.image"
          :src="product.image"
          :alt="product.title"
          class="square-image"
          :loading="eager ? 'eager' : 'lazy'"
          @error="handleProductImageError"
        />
        <span v-if="isSold" class="media-ribbon ribbon-sold">已售出</span>
        <span v-else-if="isReserved" class="media-ribbon ribbon-reserved">面交预留中</span>
        <span v-else-if="product.price === 0" class="media-ribbon ribbon-free">校园免费送</span>

        <span v-if="photoCount > 1" class="photo-count" aria-hidden="true">
          <AppIcon name="camera" :size="12" />
          {{ photoCount }}
        </span>
      </div>

      <div class="square-card-body">
        <div class="price-row">
          <span class="square-price">¥{{ formatPrice(product.price) }}</span>
          <span v-if="hasDiscount" class="origin-price">¥{{ product.originalPrice }}</span>
          <span v-if="product.negotiable && product.status === 'available'" class="deal-chip">
            可小刀
          </span>
        </div>

        <h2 class="card-title">{{ product.title }}</h2>

        <p class="square-meta">
          <span class="meta-loc">
            <AppIcon name="pin" :size="12" />
            <span>{{ product.pickupLocation }}</span>
          </span>
          <span class="meta-dot" aria-hidden="true">·</span>
          <span class="meta-cond">{{ product.condition }}</span>
        </p>

        <div class="square-card-footer">
          <span class="seller-mini">
            <span class="seller-dot" :style="{ backgroundColor: avatarBg }" aria-hidden="true">
              {{ sellerInitial(displaySeller) }}
            </span>
            <span class="seller-label">{{ displaySeller }}</span>
            <span class="time-label">· {{ formatRelativeTime(product.createdAt) }}</span>
          </span>
          <ProductStatusBadge :status="product.status" />
        </div>
      </div>
    </RouterLink>
    <FavoriteButton :product="product" variant="icon" class="card-fav" />
  </article>
</template>

<style scoped>
.card-wrap {
  display: flex;
  position: relative;
  min-width: 0;
  width: 100%;
}

.card-fav {
  position: absolute;
  right: 10px;
  top: 10px;
  z-index: 2;
}

.square-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  background: var(--bg-surface);
  color: inherit;
  overflow: hidden;
  box-shadow: var(--shadow-card);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.square-card:hover {
  text-decoration: none;
  border-color: var(--border-strong);
  box-shadow: var(--shadow-hover);
  transform: translateY(-2px);
}

.media-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  background: #ece7dd;
  overflow: hidden;
}

.square-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
}

.square-card:hover .square-image {
  transform: scale(1.03);
}

.is-sold .square-image {
  filter: saturate(0.55) contrast(0.95);
  opacity: 0.85;
}

.media-ribbon {
  position: absolute;
  left: 10px;
  top: 10px;
  padding: 3px 9px;
  border-radius: var(--radius-sm);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.3;
  backdrop-filter: blur(6px);
}

.ribbon-sold {
  background: rgba(29, 27, 24, 0.74);
  color: #fff;
}

.ribbon-reserved {
  background: rgba(154, 95, 18, 0.9);
  color: #fff;
}

.ribbon-free {
  background: rgba(30, 90, 73, 0.9);
  color: #fff;
}

.photo-count {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: var(--radius-pill);
  background: rgba(29, 27, 24, 0.65);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.square-card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 12px 13px 13px;
  min-width: 0;
}

.price-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}

.square-price {
  color: var(--color-price);
  font-size: 1.15rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.is-sold .square-price {
  color: var(--ink-secondary);
}

.origin-price {
  color: var(--ink-tertiary);
  font-size: 0.76rem;
  text-decoration: line-through;
  font-variant-numeric: tabular-nums;
}

.deal-chip {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 0.68rem;
  font-weight: 600;
}

.card-title {
  margin: 0 0 8px;
  font-size: 0.94rem;
  font-weight: 600;
  line-height: 1.4;
  min-height: 2.8em;
  color: var(--ink-primary);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.square-card:hover .card-title {
  color: var(--color-primary);
}

.square-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 11px;
  color: var(--ink-secondary);
  font-size: 0.78rem;
  min-width: 0;
}

.meta-loc {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  overflow: hidden;
}

.meta-loc span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meta-cond {
  flex-shrink: 0;
  white-space: nowrap;
}

.meta-dot {
  flex-shrink: 0;
  opacity: 0.55;
}

.square-card-footer {
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid #f1ede6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.seller-mini {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-size: 0.75rem;
  color: var(--ink-secondary);
}

.seller-dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: #fff;
  font-size: 0.66rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.seller-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.time-label {
  color: var(--ink-tertiary);
  white-space: nowrap;
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .card-fav {
    right: 6px;
    top: 6px;
  }

  .square-card-body {
    padding: 9px 10px 10px;
  }

  .square-price {
    font-size: 1.02rem;
  }

  .origin-price,
  .time-label {
    display: none;
  }

  .card-title {
    font-size: 0.85rem;
    margin-bottom: 6px;
  }

  .square-meta {
    font-size: 0.72rem;
    margin-bottom: 8px;
  }

  .square-card-footer {
    padding-top: 7px;
  }
}
</style>
