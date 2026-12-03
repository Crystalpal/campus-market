<script setup>
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import ProductCard from '@/components/ProductCard.vue'
import ProductFilters from '@/components/ProductFilters.vue'
import { useProductStore } from '@/stores/product.js'

const store = useProductStore()
const keyword = ref('')
const category = ref('')
const sortOrder = ref('newest')
const productFilters = useTemplateRef('productFilters')

const visibleProducts = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  // filter 返回新数组，稳定排序时同价商品沿用 Store 中的顺序。
  const products = store.products.filter(
    (product) =>
      product.title.toLowerCase().includes(query) &&
      (!category.value || product.category === category.value),
  )

  switch (sortOrder.value) {
    case 'price-asc':
      return products.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return products.sort((a, b) => b.price - a.price)
    default:
      return products.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }
})

function resetFilters() {
  keyword.value = ''
  category.value = ''
  sortOrder.value = 'newest'
  productFilters.value?.focusSearch()
}
</script>

<template>
  <header class="page-heading">
    <h1>商品广场</h1>
  </header>

  <ProductFilters
    ref="productFilters"
    v-model:keyword="keyword"
    v-model:category="category"
    v-model:sort-order="sortOrder"
  />

  <p class="square-count muted" role="status">共 {{ visibleProducts.length }} 件商品</p>

  <ul v-if="visibleProducts.length" class="square-grid" aria-label="商品列表" role="list">
    <li v-for="product in visibleProducts" :key="product.id" class="square-item">
      <ProductCard :product="product" />
    </li>
  </ul>

  <div v-else-if="store.products.length" class="panel empty-state">
    <h2>没有找到符合条件的商品</h2>
    <button class="button" type="button" @click="resetFilters">重置筛选</button>
  </div>

  <div v-else class="panel empty-state">
    <h2>广场暂无商品</h2>
    <RouterLink class="button button-primary" to="/publish">发布商品</RouterLink>
  </div>
</template>

<style scoped>
.square-count {
  margin: 24px 0 16px;
}

.square-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.square-item {
  display: flex;
  min-width: 0;
}

@media (max-width: 760px) {
  .square-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (max-width: 359px) {
  .square-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
