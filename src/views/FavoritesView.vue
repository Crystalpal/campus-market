<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ProductCard from '@/components/ProductCard.vue'
import { useFavoritesStore } from '@/stores/favorites.js'
import { useHistoryStore } from '@/stores/history.js'

const favorites = useFavoritesStore()
const history = useHistoryStore()
const filterMode = ref('all') // 'all' | 'available' | 'inactive'

const availableCount = computed(
  () => favorites.items.filter((item) => item.status === 'available').length,
)

const visibleFavorites = computed(() => {
  if (filterMode.value === 'available') {
    return favorites.items.filter((item) => item.status === 'available')
  }
  if (filterMode.value === 'inactive') {
    return favorites.items.filter((item) => item.status !== 'available')
  }
  return favorites.items
})
</script>

<template>
  <section class="favorites-page">
    <header class="fav-head">
      <div>
        <h1>我的收藏</h1>
        <p class="muted" role="status">
          共 {{ favorites.items.length }} 件 · 其中 {{ availableCount }} 件在售
        </p>
      </div>

      <div
        v-if="favorites.items.length"
        class="fav-tabs"
        role="group"
        aria-label="按在售状态筛选收藏"
      >
        <button
          type="button"
          class="fav-tab"
          :class="{ active: filterMode === 'all' }"
          @click="filterMode = 'all'"
        >
          全部（{{ favorites.items.length }}）
        </button>
        <button
          type="button"
          class="fav-tab"
          :class="{ active: filterMode === 'available' }"
          @click="filterMode = 'available'"
        >
          仅看在售（{{ availableCount }}）
        </button>
        <button
          type="button"
          class="fav-tab"
          :class="{ active: filterMode === 'inactive' }"
          @click="filterMode = 'inactive'"
        >
          预留/已售（{{ favorites.items.length - availableCount }}）
        </button>
      </div>
    </header>

    <ul v-if="visibleFavorites.length" class="square-grid" role="list">
      <li v-for="product in visibleFavorites" :key="product.id" class="square-item">
        <ProductCard :product="product" />
      </li>
    </ul>

    <section v-else-if="favorites.items.length" class="panel empty-state">
      <h2>这个分组里暂时没有收藏</h2>
      <p>切换到「全部」可以查看你收藏的其他商品。</p>
      <button type="button" class="button" @click="filterMode = 'all'">查看全部收藏</button>
    </section>

    <section v-else class="empty-state panel">
      <h2>还没有收藏商品</h2>
      <p>在商品广场或详情页点一下爱心「收藏」，遇到降价或状态变化会在这里同步显示。</p>
      <RouterLink class="button button-primary" to="/">去商品广场</RouterLink>
    </section>

    <!-- 最近浏览足迹 -->
    <section v-if="history.viewedProducts.length" class="history-section" aria-label="最近浏览商品">
      <div class="history-head">
        <div>
          <h2>最近浏览</h2>
          <p class="muted">本地记录你最近看过的 {{ history.viewedProducts.length }} 件校园闲置</p>
        </div>
        <button type="button" class="button button-small" @click="history.clearViewed()">
          清空浏览记录
        </button>
      </div>
      <ul class="square-grid" role="list">
        <li
          v-for="item in history.viewedProducts.slice(0, 4)"
          :key="'hist-' + item.id"
          class="square-item"
        >
          <ProductCard :product="item" />
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.favorites-page {
  display: grid;
  gap: 20px;
}

.fav-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.fav-head h1 {
  margin: 0 0 3px;
}

.fav-head p {
  margin: 0;
  font-size: 0.88rem;
}

.fav-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.fav-tab {
  min-height: 36px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.82rem;
  font-weight: 600;
}

.fav-tab.active {
  background: var(--ink-primary);
  border-color: var(--ink-primary);
  color: #fff;
}

.history-section {
  display: grid;
  gap: 14px;
  padding-top: 18px;
  border-top: 1px solid var(--border-subtle);
}

.history-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.history-head h2 {
  margin: 0 0 2px;
}

.history-head p {
  margin: 0;
  font-size: 0.82rem;
}
</style>
