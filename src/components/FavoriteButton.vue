<script setup>
import { useFavoritesStore } from '@/stores/favorites.js'
defineProps({ product: { type: Object, required: true } })
const favorites = useFavoritesStore()
</script>
<template>
  <button
    class="favorite"
    type="button"
    :aria-label="'收藏' + product.title"
    :aria-pressed="favorites.has(product.id)"
    @click="favorites.toggle(product.id)"
  >
    <span aria-hidden="true">{{ favorites.has(product.id) ? '♥' : '♡' }}</span
    >{{ favorites.has(product.id) ? '已收藏' : '收藏' }}
  </button>
</template>
<style scoped>
.favorite {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  justify-content: center;
  min-height: 44px;
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 24px;
  padding: 6px 14px;
  font-weight: 600;
  font-size: 14px;
  color: var(--color-primary);
}
.favorite span {
  font: 22px/1 Arial;
}
.favorite[aria-pressed='true'] {
  background: #fff0ef;
  color: #a72e41;
  border-color: #f6cecf;
}
</style>
