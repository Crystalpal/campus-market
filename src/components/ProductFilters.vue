<script setup>
import { computed, ref, useTemplateRef } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useHistoryStore } from '@/stores/history.js'
import { CAMPUS_ZONES, HOT_SEARCH_TERMS, PRODUCT_CATEGORIES } from '@/utils/product.js'

const status = defineModel('status', { type: String, required: true })
const keyword = defineModel('keyword', { type: String, required: true })
const category = defineModel('category', { type: String, required: true })
const sortOrder = defineModel('sortOrder', { type: String, required: true })
const zone = defineModel('zone', { type: String, default: '' })
const priceRange = defineModel('priceRange', { type: String, default: '' })
const negotiableOnly = defineModel('negotiableOnly', { type: Boolean, default: false })

const searchInput = useTemplateRef('searchInput')
const history = useHistoryStore()
const mobileFiltersOpen = ref(false)

const activeExtraCount = computed(() => {
  let n = 0
  if (status.value) n += 1
  if (zone.value) n += 1
  if (priceRange.value) n += 1
  if (negotiableOnly.value) n += 1
  return n
})

function focusSearch() {
  searchInput.value?.focus()
}

function applySearchTerm(term) {
  keyword.value = term
  history.recordSearch(term)
}

function onSearchCommit() {
  if (keyword.value.trim()) history.recordSearch(keyword.value)
}

function clearKeyword() {
  keyword.value = ''
  focusSearch()
}

defineExpose({ focusSearch })
</script>

<template>
  <section class="market-controls" role="search" aria-label="筛选与发现商品">
    <!-- 主搜索条 + 热门词 -->
    <div class="search-row">
      <div class="search-shell">
        <AppIcon name="search" :size="17" class="search-icon" />
        <input
          ref="searchInput"
          v-model="keyword"
          class="search-input"
          type="search"
          aria-label="搜索商品"
          placeholder="搜教材、键盘、宿舍台灯、自行车或交易地点…"
          @keydown.enter="onSearchCommit"
          @blur="onSearchCommit"
        />
        <button
          v-if="keyword"
          type="button"
          class="clear-search"
          aria-label="清空搜索词"
          @click="clearKeyword"
        >
          <AppIcon name="x" :size="15" />
        </button>
      </div>

      <div class="quick-terms" aria-label="热门与最近搜索">
        <template v-if="history.searches.length">
          <span class="term-caption">最近</span>
          <button
            v-for="term in history.searches.slice(0, 3)"
            :key="'recent-' + term"
            type="button"
            class="term-chip term-recent"
            @click="applySearchTerm(term)"
          >
            {{ term }}
          </button>
        </template>
        <span class="term-caption">热搜</span>
        <button
          v-for="term in HOT_SEARCH_TERMS"
          :key="term"
          type="button"
          class="term-chip"
          :class="{ active: keyword.trim() === term }"
          @click="applySearchTerm(term)"
        >
          {{ term }}
        </button>
      </div>
    </div>

    <!-- 分类胶囊条 -->
    <div class="category-bar" role="group" aria-label="商品分类">
      <button
        type="button"
        class="cat-pill"
        :class="{ active: category === '' }"
        :aria-pressed="category === ''"
        @click="category = ''"
      >
        全部分类
      </button>
      <button
        v-for="option in PRODUCT_CATEGORIES"
        :key="option"
        type="button"
        class="cat-pill"
        :class="{ active: category === option }"
        :aria-pressed="category === option"
        @click="category = category === option ? '' : option"
      >
        {{ option }}
      </button>
    </div>

    <!-- 移动端精简筛选开关条（避免首屏被表单占满） -->
    <div class="mobile-quick-bar">
      <label class="mobile-sort-pill" for="mobile-square-sort">
        <select id="mobile-square-sort" v-model="sortOrder" aria-label="移动端排序">
          <option value="newest">在售优先 · 最新</option>
          <option value="price-asc">价格从低到高</option>
          <option value="price-desc">价格从高到低</option>
        </select>
      </label>

      <button
        type="button"
        class="mobile-chip"
        :class="{ active: status === 'available' }"
        @click="status = status === 'available' ? '' : 'available'"
      >
        仅看在售
      </button>

      <button
        type="button"
        class="mobile-chip"
        :class="{ active: mobileFiltersOpen || activeExtraCount > 0 }"
        :aria-expanded="mobileFiltersOpen"
        @click="mobileFiltersOpen = !mobileFiltersOpen"
      >
        <AppIcon name="sliders" :size="14" />
        筛选
        <span v-if="activeExtraCount > 0" class="filter-count-dot">{{ activeExtraCount }}</span>
      </button>
    </div>

    <!-- 桌面常显 / 移动端折叠的精细组合筛选条 -->
    <div class="filter-toolbar" :class="{ 'is-open': mobileFiltersOpen }">
      <div class="toolbar-selects">
        <label class="select-chip category-select-chip" for="product-square-category">
          <span class="sr-label">分类</span>
          <select id="product-square-category" v-model="category" aria-label="分类">
            <option value="">全部分类</option>
            <option v-for="option in PRODUCT_CATEGORIES" :key="option" :value="option">
              {{ option }}
            </option>
          </select>
        </label>

        <label class="select-chip" for="square-status">
          <span class="sr-label">状态</span>
          <select id="square-status" v-model="status" aria-label="状态">
            <option value="">全部状态</option>
            <option value="available">在售</option>
            <option value="reserved">已预留</option>
            <option value="sold">已售</option>
          </select>
        </label>

        <label class="select-chip" for="square-zone">
          <span class="sr-label">片区</span>
          <select id="square-zone" v-model="zone" aria-label="交易片区">
            <option value="">全校片区</option>
            <option v-for="z in CAMPUS_ZONES" :key="z" :value="z">{{ z }}</option>
          </select>
        </label>

        <label class="select-chip" for="square-price-range">
          <span class="sr-label">预算</span>
          <select id="square-price-range" v-model="priceRange" aria-label="价格区间">
            <option value="">全部预算</option>
            <option value="free">免费送（¥0）</option>
            <option value="under-50">¥50 以下</option>
            <option value="50-150">¥50 – ¥150</option>
            <option value="over-150">¥150 以上</option>
          </select>
        </label>

        <button
          type="button"
          class="toggle-chip"
          :class="{ active: negotiableOnly }"
          :aria-pressed="negotiableOnly"
          @click="negotiableOnly = !negotiableOnly"
        >
          仅看可小刀
        </button>
      </div>

      <label class="sort-chip" for="product-square-sort">
        <AppIcon name="sliders" :size="14" />
        <span class="sr-label">排序</span>
        <select id="product-square-sort" v-model="sortOrder" aria-label="排序">
          <option value="newest">在售优先 · 最新</option>
          <option value="price-asc">价格从低到高</option>
          <option value="price-desc">价格从高到低</option>
        </select>
      </label>
    </div>
  </section>
</template>

<style scoped>
.market-controls {
  display: grid;
  gap: 10px;
  margin-bottom: 12px;
}

.search-row {
  display: grid;
  gap: 7px;
}

.search-shell {
  position: relative;
  display: flex;
  align-items: center;
  background: var(--bg-surface);
  border: 1.5px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 0 10px 0 13px;
  min-height: 44px;
  box-shadow: var(--shadow-card);
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.search-shell:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(201, 70, 36, 0.12);
}

.search-icon {
  color: var(--ink-tertiary);
  flex-shrink: 0;
  margin-right: 9px;
}

.search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--ink-primary);
  font-size: 0.92rem;
  min-height: 40px;
  outline: none;
}

.search-input::placeholder {
  color: var(--ink-tertiary);
}

.clear-search {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  flex-shrink: 0;
}

.quick-terms {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.quick-terms::-webkit-scrollbar {
  display: none;
}

.term-caption {
  flex-shrink: 0;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--ink-tertiary);
  margin-right: 2px;
}

.term-chip {
  flex: 0 0 auto;
  min-height: 26px;
  padding: 2px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  font-size: 0.76rem;
  font-weight: 500;
  white-space: nowrap;
}

.term-chip:hover {
  background: #e4ddd1;
  color: var(--ink-primary);
}

.term-recent {
  background: var(--bg-surface);
  border-color: var(--border-subtle);
}

.term-chip.active {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  border-color: #f0c9bd;
  font-weight: 600;
}

.category-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow-x: auto;
  padding-bottom: 1px;
  scrollbar-width: none;
}

.category-bar::-webkit-scrollbar {
  display: none;
}

.cat-pill {
  flex: 0 0 auto;
  min-height: 36px;
  padding: 0 13px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.84rem;
  font-weight: 500;
  white-space: nowrap;
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease,
    color 0.14s ease;
}

.cat-pill:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.cat-pill.active {
  background: var(--ink-primary);
  border-color: var(--ink-primary);
  color: #fff;
  font-weight: 600;
}

.mobile-quick-bar {
  display: none;
}

.filter-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
}

.toolbar-selects {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.select-chip,
.sort-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  padding: 0 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-primary);
  font-size: 0.82rem;
}

.sr-label {
  color: var(--ink-tertiary);
  font-size: 0.74rem;
  font-weight: 600;
  white-space: nowrap;
}

.select-chip select,
.sort-chip select {
  border: 0;
  background: transparent;
  color: var(--ink-primary);
  font-size: 0.82rem;
  font-weight: 600;
  padding: 3px 2px;
  min-width: 0;
  outline: none;
  cursor: pointer;
}

.toggle-chip {
  min-height: 34px;
  padding: 0 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
}

.toggle-chip:hover {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.toggle-chip.active {
  background: var(--color-primary-soft);
  border-color: #eab9aa;
  color: var(--color-primary);
}

.category-select-chip {
  display: none;
}

@media (max-width: 720px) {
  .category-select-chip {
    display: inline-flex;
  }
  .market-controls {
    gap: 8px;
    margin-bottom: 10px;
  }

  .mobile-quick-bar {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .mobile-sort-pill {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    min-height: 36px;
    padding: 0 8px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-subtle);
    background: var(--bg-surface);
  }

  .mobile-sort-pill select {
    width: 100%;
    border: 0;
    background: transparent;
    color: var(--ink-primary);
    font-size: 0.8rem;
    font-weight: 600;
    outline: none;
  }

  .mobile-chip {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 36px;
    padding: 0 10px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-subtle);
    background: var(--bg-surface);
    color: var(--ink-secondary);
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .mobile-chip.active {
    background: var(--color-primary-soft);
    border-color: #eab9aa;
    color: var(--color-primary);
  }

  .filter-count-dot {
    display: inline-grid;
    place-items: center;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: var(--radius-pill);
    background: var(--color-primary);
    color: #fff;
    font-size: 0.68rem;
    font-weight: 700;
  }

  .filter-toolbar {
    display: none;
    padding: 8px;
    gap: 6px;
  }

  .filter-toolbar.is-open {
    display: flex;
  }

  .toolbar-selects {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  .select-chip {
    width: 100%;
    padding: 0 8px;
  }

  .select-chip select {
    width: 100%;
    font-size: 0.8rem;
  }

  .toggle-chip {
    grid-column: 1 / -1;
    width: 100%;
  }

  .sort-chip {
    display: none;
  }
}
</style>
