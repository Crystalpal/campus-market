<script setup>
import { useTemplateRef } from 'vue'
import { PRODUCT_CATEGORIES } from '@/utils/product.js'

const status = defineModel('status', { type: String, required: true })
const keyword = defineModel('keyword', { type: String, required: true })
const category = defineModel('category', { type: String, required: true })
const sortOrder = defineModel('sortOrder', { type: String, required: true })
const searchInput = useTemplateRef('searchInput')

function focusSearch() {
  searchInput.value?.focus()
}

defineExpose({ focusSearch })
</script>

<template>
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
      <label for="square-status">状态</label
      ><select id="square-status" v-model="status">
        <option value="">全部</option>
        <option value="available">在售</option>
        <option value="sold">已售</option>
      </select>
    </div>
    <div class="square-field">
      <label for="product-square-sort">排序</label>
      <select id="product-square-sort" v-model="sortOrder">
        <option value="newest">最新发布</option>
        <option value="price-asc">价格升序</option>
        <option value="price-desc">价格降序</option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.square-filters {
  display: grid;
  grid-template-columns: minmax(0, 2fr) repeat(3, minmax(0, 1fr));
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

@media (max-width: 760px) {
  .square-filters {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  .square-search {
    grid-column: 1 / -1;
  }
  .square-filters {
    gap: 10px;
    padding: 12px;
  }
  .square-field select {
    font-size: 14px;
    padding: 3px;
  }
  .square-field {
    font-size: 14px;
    gap: 4px;
  }
}
@media (max-width: 359px) {
  .square-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .square-search {
    grid-column: auto;
  }
}
</style>
