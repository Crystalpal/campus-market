<script setup>
import { computed, nextTick, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import MyProductItem from '@/components/MyProductItem.vue'
import { useProductStore } from '@/stores/product.js'
import { resetAllDemoData } from '@/utils/resetDemo.js'

const store = useProductStore()
const selectedStatus = ref('all')
const pendingAction = ref({ id: '', action: '' })
const message = ref('')
const confirmingReset = ref(false)

const mine = computed(() =>
  [...store.getProductsByOwner(store.currentUserId)].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  ),
)

const availableCount = computed(
  () => mine.value.filter((item) => item.status === 'available').length,
)
const reservedCount = computed(() => mine.value.filter((item) => item.status === 'reserved').length)
const soldCount = computed(() => mine.value.filter((item) => item.status === 'sold').length)

const filters = computed(() => [
  { value: 'all', label: '全部', count: mine.value.length },
  { value: 'available', label: '在售', count: availableCount.value },
  { value: 'reserved', label: '已预留', count: reservedCount.value },
  { value: 'sold', label: '已售', count: soldCount.value },
])

const visibleProducts = computed(() =>
  mine.value.filter(
    (item) => selectedStatus.value === 'all' || item.status === selectedStatus.value,
  ),
)

function selectStatus(status) {
  selectedStatus.value = status
  pendingAction.value = { id: '', action: '' }
}

function requestAction(productId, action) {
  pendingAction.value = { id: productId, action }
}

function cancelAction() {
  pendingAction.value = { id: '', action: '' }
}

function confirmAction(product) {
  const act = pendingAction.value.action
  let verb = '标记为已售'
  if (act === 'relist') {
    verb = '重新上架'
    store.relistProduct(product.id)
  } else if (act === 'reserve') {
    verb = '标记为已预留'
    store.reserveProduct(product.id)
  } else if (act === 'cancel-reserve') {
    verb = '取消预留并恢复在售'
    store.cancelReserve(product.id)
  } else {
    store.markAsSold(product.id)
  }

  if (selectedStatus.value !== 'all') {
    nextTick(() => document.querySelector('.filter-button.selected')?.focus())
  }
  pendingAction.value = { id: '', action: '' }
  message.value = store.persistenceError
    ? `“${product.title}”已在当前页面${verb}，但尚未保存到浏览器。`
    : `“${product.title}”已${verb}。`
}

function handleUpgradePreserve() {
  const added = store.upgradeCatalogPreserveMine()
  message.value = added
    ? `已补充 ${added} 件 V3 演示集市商品，你原有的发布与编辑全部保留。`
    : '当前集市数据已是完整 V3 版本。'
}

function handleResetDemo() {
  const restored = resetAllDemoData()
  confirmingReset.value = false
  selectedStatus.value = 'all'
  pendingAction.value = { id: '', action: '' }
  message.value = restored
    ? '已恢复 30 件演示商品，并重置收藏、消息和浏览历史。'
    : '无法恢复，原数据已保留。请检查浏览器存储后重试。'
}
</script>

<template>
  <header class="page-heading mine-heading">
    <div>
      <p class="eyebrow">闲置管理 · {{ store.currentUserProfile.name }}</p>
      <h1>我的发布</h1>
      <p class="muted">管理在售、约面交预留和已售商品，状态变更会同步到广场、收藏与消息。</p>
    </div>
    <RouterLink class="button button-primary" to="/publish">
      <AppIcon name="plus" :size="16" />
      发布一件闲置
    </RouterLink>
  </header>

  <div class="mine-summary" aria-label="发布统计">
    <div>
      <span>共发布</span>
      <strong>{{ mine.length }}<small>件</small></strong>
    </div>
    <div>
      <span>在售中</span>
      <strong class="tone-pine">{{ availableCount }}<small>件</small></strong>
    </div>
    <div>
      <span>约面交预留</span>
      <strong class="tone-ochre">{{ reservedCount }}<small>件</small></strong>
    </div>
    <div>
      <span>已售出</span>
      <strong class="tone-muted">{{ soldCount }}<small>件</small></strong>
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
      <MyProductItem
        v-for="product in visibleProducts"
        :key="product.id"
        :product="product"
        :confirm-action="pendingAction.id === product.id ? pendingAction.action : ''"
        @request-action="(act) => requestAction(product.id, act)"
        @confirm-action="confirmAction(product)"
        @cancel-action="cancelAction"
      />
    </ul>

    <div v-else class="empty-state">
      <h2>{{ mine.length ? '这个状态下暂无商品' : '还没有发布过闲置' }}</h2>
      <p>
        {{
          mine.length
            ? '切换其他状态标签查看你的商品。'
            : '整理一下书架和宿舍，把用不上的好物转给需要的同学。'
        }}
      </p>
      <button v-if="mine.length" class="button" type="button" @click="selectStatus('all')">
        查看全部
      </button>
      <RouterLink v-else class="button button-primary" to="/publish">发布第一件闲置</RouterLink>
    </div>
  </section>

  <!-- 本地演示数据版本与恢复管理 -->
  <section class="panel data-utility" aria-label="演示数据管理">
    <div class="utility-copy">
      <h2>本地演示数据与版本兼容</h2>
      <p class="muted">
        当前数据版本：<strong>{{ store.dataVersion }}</strong> · 广场共有
        <strong>{{ store.products.length }}</strong> 件商品，仅保存在当前浏览器 localStorage。
      </p>
    </div>
    <div class="utility-actions">
      <button type="button" class="button button-small" @click="handleUpgradePreserve">
        补充 V3 演示商品（保留我的修改）
      </button>
      <button
        v-if="!confirmingReset"
        type="button"
        class="button button-small button-subtle"
        @click="confirmingReset = true"
      >
        恢复默认演示数据
      </button>
      <template v-else>
        <p>恢复将覆盖本地商品，并重置收藏、消息和浏览历史。</p>
        <button type="button" class="button button-small button-primary" @click="handleResetDemo">
          确认恢复 30 件默认数据
        </button>
        <button type="button" class="button button-small" @click="confirmingReset = false">
          取消
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.mine-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}

.mine-summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  padding: 18px 0;
  box-shadow: var(--shadow-card);
}

.mine-summary > div {
  padding-inline: 24px;
  border-right: 1px solid var(--border-subtle);
}

.mine-summary > div:last-child {
  border-right: 0;
}

.mine-summary span {
  color: var(--ink-secondary);
  font-size: 0.82rem;
  font-weight: 500;
}

.mine-summary strong {
  display: block;
  margin-top: 4px;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.mine-summary small {
  margin-left: 5px;
  color: var(--ink-tertiary);
  font-weight: 400;
  font-size: 0.82rem;
}

.tone-pine {
  color: var(--tone-pine);
}

.tone-ochre {
  color: var(--tone-ochre);
}

.tone-muted {
  color: var(--ink-secondary);
}

.mine-message {
  margin: 10px 0;
  color: var(--tone-pine);
  font-weight: 600;
  font-size: 0.9rem;
}

.mine-message:empty {
  margin: 12px 0 0;
  min-height: 0;
}

.mine-panel {
  padding: 0;
  overflow: hidden;
  margin-bottom: 18px;
}

.mine-toolbar {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border-subtle);
  background: #fbf9f5;
}

.filter-button {
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  min-height: 38px;
  padding: 6px 14px;
  background: transparent;
  color: var(--ink-secondary);
  font-size: 0.88rem;
  font-weight: 500;
}

.filter-button:hover {
  background: var(--bg-subtle);
  color: var(--ink-primary);
}

.filter-button.selected {
  background: var(--ink-primary);
  color: #fff;
  font-weight: 600;
}

.filter-button span {
  margin-left: 5px;
  font-size: 0.78rem;
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
}

.mine-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.data-utility {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  padding: 16px 20px;
  background: #fbf9f5;
}

.utility-copy h2 {
  margin: 0 0 3px;
  font-size: 0.96rem;
}

.utility-copy p {
  margin: 0;
  font-size: 0.83rem;
}

.utility-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 720px) {
  .mine-heading {
    flex-direction: column;
    align-items: flex-start;
  }

  .mine-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 14px;
    padding: 14px 0;
  }

  .mine-summary > div:nth-child(2) {
    border-right: 0;
  }

  .mine-summary > div {
    padding-inline: 16px;
  }

  .mine-summary strong {
    font-size: 1.45rem;
  }

  .mine-toolbar {
    padding: 10px 12px;
    gap: 4px;
  }

  .filter-button {
    padding: 6px 10px;
    font-size: 0.82rem;
  }
}
</style>
