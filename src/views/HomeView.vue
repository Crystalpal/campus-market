<script setup>
import { computed, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import ProductCard from '@/components/ProductCard.vue'
import ProductFilters from '@/components/ProductFilters.vue'
import { useProductStore } from '@/stores/product.js'
import {
  CAMPUS_TOPICS,
  CAMPUS_ZONES,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
} from '@/utils/product.js'

const store = useProductStore()
const route = useRoute()
const router = useRouter()
const productFilters = useTemplateRef('productFilters')

const PRICE_RANGES = ['free', 'under-50', '50-150', 'over-150']
const TOPIC_IDS = CAMPUS_TOPICS.map((t) => t.id)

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
const status = filterParam('status', PRODUCT_STATUSES)
const sortOrder = filterParam('sort', ['newest', 'price-asc', 'price-desc'], 'newest')
const zone = filterParam('zone', CAMPUS_ZONES)
const priceRange = filterParam('price', PRICE_RANGES)
const topic = filterParam('topic', TOPIC_IDS)

const negotiableOnly = computed({
  get: () => route.query.negotiable === '1',
  set(active) {
    router.replace({
      name: 'home',
      query: { ...route.query, negotiable: active ? '1' : undefined },
    })
  },
})

const activeTopicObj = computed(() => CAMPUS_TOPICS.find((t) => t.id === topic.value) || null)

const topicCounts = computed(() => {
  const map = {}
  for (const t of CAMPUS_TOPICS) {
    map[t.id] = store.products.filter((p) => Array.isArray(p.tags) && p.tags.includes(t.tag)).length
  }
  return map
})

const marketStats = computed(() => {
  let available = 0
  let reserved = 0
  for (const item of store.products) {
    if (item.status === 'available') available += 1
    else if (item.status === 'reserved') reserved += 1
  }
  return { available, reserved, total: store.products.length }
})

function matchesPriceRange(price, range) {
  if (!range) return true
  if (range === 'free') return price === 0
  if (range === 'under-50') return price < 50
  if (range === '50-150') return price >= 50 && price <= 150
  if (range === 'over-150') return price > 150
  return true
}

const STATUS_PRIORITY = { available: 0, reserved: 1, sold: 2 }

const visibleProducts = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  const topicTag = activeTopicObj.value?.tag || ''

  const products = store.products.filter((product) => {
    const textHit =
      !query ||
      product.title.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query) ||
      product.pickupLocation.toLowerCase().includes(query) ||
      (product.campusZone || '').toLowerCase().includes(query)
    if (!textHit) return false
    if (status.value && product.status !== status.value) return false
    if (category.value && product.category !== category.value) return false
    if (zone.value && product.campusZone !== zone.value) return false
    if (negotiableOnly.value && !product.negotiable) return false
    if (!matchesPriceRange(product.price, priceRange.value)) return false
    if (topicTag && !(Array.isArray(product.tags) && product.tags.includes(topicTag))) return false
    return true
  })

  switch (sortOrder.value) {
    case 'price-asc':
      return products.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return products.sort((a, b) => b.price - a.price)
    default:
      return products.sort((a, b) => {
        if (!status.value) {
          const priDiff = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
          if (priDiff !== 0) return priDiff
        }
        return Date.parse(b.createdAt) - Date.parse(a.createdAt)
      })
  }
})

const hasActiveFilters = computed(() =>
  Boolean(
    keyword.value.trim() ||
    category.value ||
    status.value ||
    zone.value ||
    priceRange.value ||
    topic.value ||
    negotiableOnly.value ||
    sortOrder.value !== 'newest',
  ),
)

function toggleTopic(id) {
  topic.value = topic.value === id ? '' : id
}

function resetFilters() {
  router.replace({ name: 'home', query: {} })
  productFilters.value?.focusSearch()
}
</script>

<template>
  <header class="market-masthead">
    <div class="masthead-copy">
      <h1>商品广场</h1>
      <p class="muted">同校学生闲置流通 · 图书馆、宿舍楼下、食堂门口当面验货</p>
    </div>
    <div class="masthead-pulse" aria-label="集市实时概况">
      <span class="pulse-pill pulse-live">
        <i class="live-dot" aria-hidden="true"></i>
        {{ marketStats.available }} 件在售
      </span>
      <span v-if="marketStats.reserved > 0" class="pulse-pill">
        {{ marketStats.reserved }} 件约面交中
      </span>
    </div>
  </header>

  <div v-if="store.hasLegacyCatalogNotice" class="notice notice-soft" role="status">
    <p>
      检测到本地保留着旧版演示商品。可一键补充新版 30
      件校园演示集市（完整保留你已发布或修改的内容）。
    </p>
    <div class="notice-ops">
      <button
        type="button"
        class="button button-small button-primary"
        @click="store.upgradeCatalogPreserveMine()"
      >
        补充新版演示商品
      </button>
      <button type="button" class="button button-small" @click="store.dismissLegacyNotice()">
        暂不补充
      </button>
    </div>
  </div>

  <ProductFilters
    ref="productFilters"
    v-model:status="status"
    v-model:keyword="keyword"
    v-model:category="category"
    v-model:sort-order="sortOrder"
    v-model:zone="zone"
    v-model:price-range="priceRange"
    v-model:negotiable-only="negotiableOnly"
  />

  <!-- 校园场景专题入口 -->
  <section class="topic-strip" aria-label="校园精选专题">
    <button
      v-for="item in CAMPUS_TOPICS"
      :key="item.id"
      type="button"
      class="topic-card"
      :class="['tone-' + item.tone, { active: topic === item.id }]"
      :aria-pressed="topic === item.id"
      @click="toggleTopic(item.id)"
    >
      <span class="topic-head">
        <strong>{{ item.title }}</strong>
        <span class="topic-count">{{ topicCounts[item.id] }} 件好物</span>
      </span>
      <span class="topic-sub">{{ item.subtitle }}</span>
    </button>
  </section>

  <!-- 结果统计与重置 -->
  <div class="results-bar">
    <div class="results-left">
      <p class="square-count" role="status">
        共 <strong>{{ visibleProducts.length }}</strong> 件商品
      </p>
      <span v-if="activeTopicObj" class="active-topic-tag">
        <AppIcon name="tag" :size="13" />
        专题：{{ activeTopicObj.title }}
        <button type="button" class="tag-x" aria-label="取消专题筛选" @click="topic = ''">×</button>
      </span>
      <span v-if="!status && sortOrder === 'newest'" class="muted priority-hint">
        默认优先展示在售与预留商品
      </span>
    </div>

    <div class="results-right">
      <button
        v-if="hasActiveFilters || Object.keys(route.query).length"
        type="button"
        class="reset-filters"
        @click="resetFilters"
      >
        重置筛选
      </button>
    </div>
  </div>

  <!-- 商品瀑布流卡片区 -->
  <ul v-if="visibleProducts.length" class="square-grid" aria-label="商品列表" role="list">
    <li v-for="(product, index) in visibleProducts" :key="product.id" class="square-item">
      <ProductCard :product="product" :eager="index < 8" />
    </li>
  </ul>

  <div v-else-if="store.products.length" class="panel empty-state">
    <h2>没有找到符合条件的闲置商品</h2>
    <p>试试换个更简短的关键词，或放宽片区、预算和在售状态筛选。</p>
    <button class="button button-primary" type="button" @click="resetFilters">重置筛选</button>
  </div>

  <div v-else class="panel empty-state">
    <h2>广场暂时还没有商品</h2>
    <p>把宿舍书架上闲置的好物拍照挂上来，让同校同学继续用起来吧。</p>
    <div class="empty-actions">
      <RouterLink class="button button-primary" to="/publish">发布第一件闲置</RouterLink>
      <button class="button" type="button" @click="store.resetDemoData()">载入演示商品</button>
    </div>
  </div>
</template>

<style scoped>
.market-masthead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 16px;
  margin-bottom: 12px;
}

.masthead-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
}

.masthead-copy h1 {
  margin: 0;
  font-size: clamp(1.32rem, 2.2vw, 1.65rem);
}

.masthead-copy p {
  margin: 0;
  font-size: 0.85rem;
}

.masthead-pulse {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pulse-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.8rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.pulse-live {
  color: var(--tone-pine);
  border-color: #cfe3dc;
  background: var(--tone-pine-soft);
}

.live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--tone-pine);
}

.notice-ops {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.topic-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.topic-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 9px 12px;
  text-align: left;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-primary);
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    transform 0.12s ease;
}

.topic-card:hover {
  border-color: var(--border-strong);
  transform: translateY(-1px);
}

.topic-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.topic-head strong {
  font-size: 0.9rem;
  font-weight: 700;
}

.topic-count {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  white-space: nowrap;
}

.topic-sub {
  font-size: 0.76rem;
  color: var(--ink-secondary);
  line-height: 1.4;
}

.tone-terracotta {
  border-left: 3.5px solid var(--color-primary);
}

.tone-pine {
  border-left: 3.5px solid var(--tone-pine);
}

.tone-ochre {
  border-left: 3.5px solid var(--tone-ochre);
}

.tone-slate {
  border-left: 3.5px solid #455a75;
}

.topic-card.active {
  background: var(--bg-warm-tint);
  border-color: var(--color-primary);
  box-shadow: 0 0 0 1px var(--color-primary);
}

.topic-card.active .topic-count {
  background: var(--color-primary);
  color: #fff;
}

.results-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 12px;
}

.results-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.square-count {
  margin: 0;
  font-size: 0.88rem;
  color: var(--ink-secondary);
  font-variant-numeric: tabular-nums;
}

.square-count strong {
  color: var(--ink-primary);
}

.priority-hint {
  font-size: 0.78rem;
}

.active-topic-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 0.78rem;
  font-weight: 600;
}

.tag-x {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1rem;
  line-height: 1;
  padding: 0 2px;
}

.reset-filters {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ink-primary);
  padding: 5px 12px;
  font-size: 0.82rem;
  font-weight: 600;
}

.reset-filters:hover {
  background: var(--bg-subtle);
}

.empty-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
}

@media (max-width: 960px) {
  .topic-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .market-masthead {
    margin-bottom: 8px;
  }

  .masthead-copy p {
    display: none;
  }

  .topic-strip {
    display: flex;
    overflow-x: auto;
    gap: 8px;
    margin-bottom: 10px;
    padding-bottom: 2px;
    scrollbar-width: none;
  }

  .topic-strip::-webkit-scrollbar {
    display: none;
  }

  .topic-card {
    flex: 0 0 auto;
    min-width: 176px;
    padding: 8px 11px;
  }

  .topic-head {
    gap: 8px;
    white-space: nowrap;
  }

  .topic-sub {
    display: none;
  }

  .priority-hint {
    display: none;
  }
}
</style>
