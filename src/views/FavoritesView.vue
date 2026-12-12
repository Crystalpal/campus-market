<script setup>
import { useFavoritesStore } from '@/stores/favorites.js'
import ProductCard from '@/components/ProductCard.vue'
const favorites = useFavoritesStore()
</script>
<template>
  <header class="page-heading">
    <h1>我的收藏</h1>
    <p class="muted" role="status">
      共 {{ favorites.items.length }} 件 · 其中
      {{ favorites.items.filter((item) => item.status === 'available').length }} 件在售
    </p>
  </header>
  <ul v-if="favorites.items.length" class="square-grid">
    <li v-for="product in favorites.items" :key="product.id" class="square-item">
      <ProductCard :product="product" />
    </li>
  </ul>
  <section v-else class="empty-state panel">
    <h2>还没有收藏商品</h2>
    <p>在商品卡片或详情页点一下「收藏」，就能在这里找到它。</p>
    <RouterLink class="button button-primary" to="/">去商品广场</RouterLink>
  </section>
</template>
