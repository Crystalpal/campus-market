<script setup>
import { computed, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ProductCard from '@/components/ProductCard.vue'
import ProductFilters from '@/components/ProductFilters.vue'
import { useProductStore } from '@/stores/product.js'
import { PRODUCT_CATEGORIES } from '@/utils/product.js'

const store = useProductStore()
const route = useRoute()
const router = useRouter()
function filterParam(name, allowed, initial = '') {
  return computed({
    get() {
      const value = route.query[name]
      return typeof value === 'string' && (!allowed || allowed.includes(value)) ? value : initial
    },
    set(value) {
      router.replace({
        name: 'home',
        query: { ...route.query, [name]: value === initial ? undefined : value },
      })
    },
  })
}
const keyword = filterParam('keyword')
const category = filterParam('category', PRODUCT_CATEGORIES)
const status = filterParam('status', ['available', 'sold'])
const sortOrder = filterParam('sort', ['newest', 'price-asc', 'price-desc'], 'newest')
const productFilters = useTemplateRef('productFilters')

const visibleProducts = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  // filter 返回新数组，稳定排序时同价商品沿用 Store 中的顺序。
  const products = store.products.filter(
    (product) =>
      product.title.toLowerCase().includes(query) &&
      (!status.value || product.status === status.value) &&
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
  router.replace({ name: 'home', query: {} })
  productFilters.value?.focusSearch()
}
</script>

<template>
  <header class="market-hero">
    <div>
      <h1>商品广场</h1>
      <p>在校园里，给闲置好物找个新主人。</p>
    </div>
    <RouterLink to="/publish" class="button button-primary">＋ 发布闲置</RouterLink>
  </header>

  <ProductFilters
    ref="productFilters"
    v-model:status="status"
    v-model:keyword="keyword"
    v-model:category="category"
    v-model:sort-order="sortOrder"
  />

  <p class="square-count muted" role="status">共 {{ visibleProducts.length }} 件商品</p>
  <button
    v-if="visibleProducts.length && Object.keys(route.query).length"
    class="reset-filters"
    @click="resetFilters"
  >
    重置筛选
  </button>

  <ul v-if="visibleProducts.length" class="square-grid" aria-label="商品列表" role="list">
    <li v-for="product in visibleProducts" :key="product.id" class="square-item">
      <ProductCard :product="product" />
    </li>
  </ul>

  <div v-else-if="store.products.length" class="panel empty-state">
    <h2>没有找到符合条件的商品</h2>
    <p>试试更短的关键词，或放宽分类和在售状态。</p>
    <button class="button" type="button" @click="resetFilters">重置筛选</button>
  </div>

  <div v-else class="panel empty-state">
    <h2>广场暂无商品</h2>
    <RouterLink class="button button-primary" to="/publish">发布商品</RouterLink>
  </div>
</template>
