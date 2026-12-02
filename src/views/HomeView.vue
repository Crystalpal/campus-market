<script setup>
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink } from 'vue-router'
import { useProductStore } from '@/stores/product.js'
import { formatPrice, handleProductImageError, PRODUCT_CATEGORIES } from '@/utils/product.js'

const store = useProductStore()
const keyword = ref('')
const category = ref('')
const sortOrder = ref('newest')
const searchInput = useTemplateRef('searchInput')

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
  searchInput.value?.focus()
}
</script>

<template>
  <header class="page-heading">
    <h1>商品广场</h1>
  </header>

  <div class="panel square-filters" role="search" aria-label="筛选商品">
    <label class="square-field square-search">
      <span>搜索商品</span>
      <input ref="searchInput" v-model="keyword" type="search" placeholder="输入商品标题" />
    </label>

    <div class="square-field">
      <label for="product-square-category">分类</label>
      <select id="product-square-category" v-model="category">
        <option value="">全部分类</option>
        <option v-for="option in PRODUCT_CATEGORIES" :key="option" :value="option">
          {{ option }}
        </option>
      </select>
    </div>

    <div class="square-field">
      <label for="product-square-sort">排序</label>
      <select id="product-square-sort" v-model="sortOrder">
        <option value="newest">最新发布</option>
        <option value="price-asc">价格从低到高</option>
        <option value="price-desc">价格从高到低</option>
      </select>
    </div>
  </div>

  <p class="square-count muted" role="status">共 {{ visibleProducts.length }} 件商品</p>

  <ul v-if="visibleProducts.length" class="square-grid" aria-label="商品列表" role="list">
    <li v-for="product in visibleProducts" :key="product.id" class="square-item">
      <RouterLink :to="{ name: 'product-detail', params: { id: product.id } }" class="square-card">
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
            <span class="badge" :class="{ 'badge-sold': product.status === 'sold' }">
              {{ product.status === 'sold' ? '已售' : '在售' }}
            </span>
          </div>
        </div>
      </RouterLink>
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
.square-filters {
  display: grid;
  grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding: 16px;
}

.square-field {
  display: grid;
  gap: 8px;
  min-width: 0;
  font-weight: 600;
}

.square-field input,
.square-field select {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 8px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  color: inherit;
  font-weight: 400;
}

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
  object-fit: cover;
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

@media (max-width: 760px) {
  .square-filters,
  .square-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .square-search {
    grid-column: 1 / -1;
  }
}

@media (max-width: 480px) {
  .square-card-body {
    padding: 8px;
  }

  .square-card-body h2 {
    font-size: 1rem;
  }
}

@media (max-width: 359px) {
  .square-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
