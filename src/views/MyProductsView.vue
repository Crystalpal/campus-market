<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useProductStore } from '../stores/product.js'
import { formatDate, formatPrice, handleProductImageError } from '../utils/product.js'

const store = useProductStore()
const selectedStatus = ref('all')
const pendingId = ref('')
const message = ref('')
const mine = computed(() =>
  [...store.getProductsByOwner(store.currentUserId)].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  ),
)
const availableCount = computed(
  () => mine.value.filter((item) => item.status === 'available').length,
)
const soldCount = computed(() => mine.value.length - availableCount.value)
const filters = computed(() => [
  { value: 'all', label: '全部', count: mine.value.length },
  { value: 'available', label: '在售', count: availableCount.value },
  { value: 'sold', label: '已售', count: soldCount.value },
])
const visibleProducts = computed(() =>
  mine.value.filter(
    (item) => selectedStatus.value === 'all' || item.status === selectedStatus.value,
  ),
)
function selectStatus(status) {
  selectedStatus.value = status
  pendingId.value = ''
}
function confirmSold(product) {
  store.markAsSold(product.id)
  pendingId.value = ''
  message.value = store.persistenceError
    ? `“${product.title}”已在当前页面标记为已售，但尚未保存到浏览器。`
    : `“${product.title}”已标记为已售。`
}
</script>

<template>
  <div class="page-heading mine-heading">
    <div>
      <p class="eyebrow">MY CAMPUS FINDS</p>
      <h1>我的发布</h1>
      <p class="muted">管理你的校园闲置，让每一件好物都有下一个故事。</p>
    </div>
    <RouterLink class="button button-primary" to="/publish">发布一件闲置</RouterLink>
  </div>
  <div class="mine-summary" aria-label="发布统计">
    <div>
      <span>共发布</span><strong>{{ mine.length }}<small>件</small></strong>
    </div>
    <div>
      <span>正在出售</span><strong>{{ availableCount }}<small>件</small></strong>
    </div>
    <div>
      <span>已找到新主人</span><strong>{{ soldCount }}<small>件</small></strong>
    </div>
  </div>
  <p class="mine-message" role="status" aria-live="polite">{{ message }}</p>
  <section class="panel mine-panel" aria-label="我的商品">
    <div class="mine-toolbar" aria-label="按商品状态筛选">
      <button
        v-for="filter in filters"
        :key="filter.value"
        type="button"
        class="filter-button"
        :class="{ selected: selectedStatus === filter.value }"
        :aria-pressed="selectedStatus === filter.value"
        @click="selectStatus(filter.value)"
      >
        {{ filter.label }} <span>{{ filter.count }}</span>
      </button>
    </div>
    <ul v-if="visibleProducts.length" class="mine-list">
      <li v-for="product in visibleProducts" :key="product.id" class="mine-item">
        <RouterLink :to="`/items/${product.id}`" class="product-thumbnail">
          <img :src="product.image" :alt="product.title" @error="handleProductImageError" />
        </RouterLink>
        <div class="mine-info">
          <div class="mine-title-line">
            <RouterLink :to="`/items/${product.id}`" class="mine-title">{{
              product.title
            }}</RouterLink>
            <span class="badge" :class="{ 'badge-sold': product.status === 'sold' }">
              {{ product.status === 'sold' ? '已售' : '在售' }}
            </span>
          </div>
          <p class="mine-meta">{{ product.category }} · {{ product.condition }}</p>
          <p class="mine-meta">
            {{ product.pickupLocation }} · {{ formatDate(product.createdAt) }} 发布
          </p>
          <p class="mine-price"><span>¥</span>{{ formatPrice(product.price) }}</p>
        </div>
        <div class="mine-actions">
          <RouterLink class="button button-small" :to="`/items/${product.id}`">查看详情</RouterLink>
          <button
            v-if="product.status === 'available' && pendingId !== product.id"
            class="button button-small button-primary"
            type="button"
            :aria-label="`将${product.title}标记为已售`"
            @click="pendingId = product.id"
          >
            标记已售
          </button>
        </div>
        <div v-if="pendingId === product.id" class="sold-confirmation">
          <p>确认“{{ product.title }}”已售出？确认后将显示为已售。</p>
          <div>
            <button
              type="button"
              class="button button-small button-primary"
              @click="confirmSold(product)"
            >
              确认已售
            </button>
            <button type="button" class="button button-small" @click="pendingId = ''">取消</button>
          </div>
        </div>
      </li>
    </ul>
    <div v-else class="empty-state">
      <h2>{{ mine.length ? '这个分类还没有商品' : '还没有发布过闲置' }}</h2>
      <p>
        {{
          mine.length
            ? '试试查看其他状态的商品。'
            : '整理一下书架和宿舍，把用不上的好物分享给同学。'
        }}
      </p>
      <button v-if="mine.length" class="button" type="button" @click="selectStatus('all')">
        查看全部
      </button>
      <RouterLink v-else class="button button-primary" to="/publish">发布第一件闲置</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.mine-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
}
.mine-heading p:last-child {
  margin-bottom: 0;
}
.mine-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background: #fff;
  padding: 24px 0;
}
.mine-summary > div {
  padding-inline: 28px;
  border-right: 1px solid var(--color-border);
}
.mine-summary > div:last-child {
  border-right: 0;
}
.mine-summary span {
  color: var(--color-muted);
  font-size: 0.875rem;
}
.mine-summary strong {
  display: block;
  font-size: 2rem;
  font-weight: 650;
  line-height: 1.5;
}
.mine-summary small {
  margin-left: 8px;
  color: var(--color-muted);
  font-weight: 400;
  font-size: 0.875rem;
}
.mine-message {
  margin: 12px 0;
  color: var(--color-primary);
  min-height: 26px;
}
.mine-panel {
  padding: 0;
  overflow: hidden;
}
.mine-toolbar {
  display: flex;
  gap: 8px;
  padding: 18px 24px;
  border-bottom: 1px solid var(--color-border);
}
.filter-button {
  border: 0;
  border-radius: 8px;
  padding: 10px 16px;
  background: transparent;
  color: var(--color-muted);
}
.filter-button.selected {
  background: #e8f3ec;
  color: var(--color-primary);
  font-weight: 650;
}
.filter-button span {
  margin-left: 6px;
  font-size: 0.875rem;
}
.mine-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.mine-item {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) auto;
  gap: 24px;
  align-items: center;
  padding: 26px;
  border-bottom: 1px solid var(--color-border);
}
.mine-item:last-child {
  border-bottom: 0;
}
.product-thumbnail {
  display: block;
  border-radius: 12px;
  overflow: hidden;
  background: #edf3ef;
}
.product-thumbnail img {
  width: 132px;
  height: 132px;
  object-fit: cover;
}
.mine-title-line {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.mine-title {
  color: #17332d;
  font-size: 1.125rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}
.mine-meta {
  margin-bottom: 4px;
  color: var(--color-muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}
.mine-price {
  margin: 10px 0 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--color-primary);
}
.mine-price span {
  margin-right: 4px;
  font-size: 1rem;
}
.mine-actions {
  display: flex;
  gap: 8px;
}
.sold-confirmation {
  grid-column: 1 / -1;
  background: #f1f6f3;
  border-radius: 8px;
  padding: 16px;
}
.sold-confirmation p {
  margin-bottom: 12px;
  overflow-wrap: anywhere;
}
.sold-confirmation > div {
  display: flex;
  gap: 12px;
}
@media (max-width: 900px) {
  .mine-actions {
    flex-direction: column;
  }
}
@media (max-width: 600px) {
  .mine-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .mine-summary {
    padding-block: 18px;
  }
  .mine-summary > div {
    padding-inline: 12px;
  }
  .mine-summary strong {
    font-size: 1.65rem;
  }
  .mine-toolbar {
    padding: 12px;
    gap: 4px;
  }
  .filter-button {
    flex: 1;
    padding-inline: 8px;
  }
  .mine-item {
    grid-template-columns: 88px minmax(0, 1fr);
    padding: 18px;
    gap: 16px;
    align-items: start;
  }
  .product-thumbnail img {
    width: 88px;
    height: 100px;
  }
  .mine-actions {
    grid-column: 1 / -1;
    flex-direction: row;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
}
</style>
