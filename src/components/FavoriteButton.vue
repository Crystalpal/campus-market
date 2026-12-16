<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useFavoritesStore } from '@/stores/favorites.js'

const props = defineProps({
  product: { type: Object, required: true },
  variant: { type: String, default: 'button' }, // 'button' | 'icon'
})

const favorites = useFavoritesStore()
const active = computed(() => favorites.has(props.product.id))
</script>

<template>
  <button
    class="favorite"
    :class="[variant === 'icon' ? 'favorite-icon' : 'favorite-button']"
    type="button"
    :aria-label="'收藏' + product.title"
    :aria-pressed="active"
    @click.stop.prevent="favorites.toggle(product.id)"
  >
    <AppIcon :name="active ? 'heart-filled' : 'heart'" :size="variant === 'icon' ? 17 : 16" />
    <span v-if="variant !== 'icon'">{{ active ? '已收藏' : '收藏' }}</span>
  </button>
</template>

<style scoped>
.favorite {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--ink-primary);
  font-weight: 600;
  font-size: 0.875rem;
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease,
    color 0.14s ease,
    transform 0.12s ease;
}

.favorite:active {
  transform: scale(0.95);
}

.favorite-button {
  min-height: 42px;
  padding: 0 16px;
  border-radius: var(--radius-md);
}

.favorite-button:hover {
  background: var(--bg-subtle);
}

.favorite-icon {
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 50%;
  border-color: rgba(255, 255, 255, 0.72);
  background: rgba(255, 253, 249, 0.9);
  backdrop-filter: blur(6px);
  color: var(--ink-secondary);
  box-shadow: 0 2px 8px rgba(29, 27, 24, 0.14);
}

.favorite-icon:hover {
  background: #ffffff;
  color: var(--color-primary);
}

.favorite[aria-pressed='true'] {
  background: #fdeceb;
  color: #be2d3c;
  border-color: #f3c4c7;
}

.favorite-icon[aria-pressed='true'] {
  background: rgba(253, 236, 235, 0.96);
  color: #be2d3c;
  border-color: #f2bcc0;
}
</style>
