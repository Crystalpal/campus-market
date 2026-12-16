<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import ProductStatusBadge from '@/components/ProductStatusBadge.vue'
import { MEETUP_TIME_SLOTS, QUICK_INQUIRY_PROMPTS, useMessagesStore } from '@/stores/messages.js'
import {
  DEFAULT_PRODUCT_IMAGE,
  formatPrice,
  formatRelativeTime,
  handleProductImageError,
} from '@/utils/product.js'

const route = useRoute()
const router = useRouter()
const messages = useMessagesStore()

const activeThreadId = ref('')
const drafts = ref({})
const draft = computed({
  get: () => drafts.value[activeThreadId.value] || '',
  set: (value) => {
    drafts.value[activeThreadId.value] = value
  },
})
const showMeetupForm = ref(false)
const meetupLocation = ref('')
const meetupTime = ref(MEETUP_TIME_SLOTS[0])
const meetupNote = ref('')
const mobileChatOpen = ref(false)
const streamEl = ref(null)

const threads = computed(() => messages.sortedThreads)

const activeThread = computed(
  () => threads.value.find((t) => t.id === activeThreadId.value) || threads.value[0] || null,
)

function syncFromQuery() {
  const qId = typeof route.query.thread === 'string' ? route.query.thread : ''
  if (qId && messages.getThreadById(qId)) {
    activeThreadId.value = qId
    mobileChatOpen.value = true
    messages.markThreadRead(qId)
  } else if (!activeThreadId.value && threads.value.length) {
    activeThreadId.value = threads.value[0].id
  }
}

watch(() => route.query.thread, syncFromQuery, { immediate: true })

watch(
  activeThread,
  (thread) => {
    if (!thread) return
    messages.markThreadRead(thread.id)
    meetupLocation.value = thread.product?.pickupLocation || '学校图书馆门口'
    nextTick(() => {
      if (streamEl.value) streamEl.value.scrollTop = streamEl.value.scrollHeight
    })
  },
  { immediate: true },
)

function selectThread(thread) {
  activeThreadId.value = thread.id
  mobileChatOpen.value = true
  showMeetupForm.value = false
  messages.markThreadRead(thread.id)
  router.replace({ name: 'messages', query: { thread: thread.id } })
}

function submitText(textOverride = '') {
  if (!activeThread.value) return
  const content = textOverride || draft.value
  if (!content.trim()) return
  const ok = messages.sendMessage(activeThread.value.id, content)
  if (ok) {
    if (!textOverride) draft.value = ''
    nextTick(() => {
      if (streamEl.value) streamEl.value.scrollTop = streamEl.value.scrollHeight
    })
  }
}

function submitMeetup() {
  if (!activeThread.value) return
  const ok = messages.sendMeetupProposal(activeThread.value.id, {
    location: meetupLocation.value,
    timeSlot: meetupTime.value,
    note: meetupNote.value,
  })
  if (ok) {
    showMeetupForm.value = false
    meetupNote.value = ''
    nextTick(() => {
      if (streamEl.value) streamEl.value.scrollTop = streamEl.value.scrollHeight
    })
  }
}
</script>

<template>
  <section class="messages-page">
    <header class="messages-head">
      <div>
        <h1>咨询与面交消息</h1>
        <p class="muted">按商品整理沟通记录，可直接发起校内面交时间与地点约定。</p>
      </div>
      <span class="demo-pill">本地演示会话 · 模拟卖家回复不发送给真实用户</span>
    </header>

    <div
      v-if="threads.length"
      class="panel chat-shell"
      :class="{ 'mobile-chat-open': mobileChatOpen }"
    >
      <!-- 左侧会话列表 -->
      <aside class="thread-sidebar" aria-label="商品咨询会话列表">
        <div class="sidebar-title">全部会话（{{ threads.length }}）</div>
        <ul class="thread-list" role="list">
          <li v-for="thread in threads" :key="thread.id">
            <button
              type="button"
              class="thread-item"
              :class="{ active: activeThread?.id === thread.id }"
              @click="selectThread(thread)"
            >
              <img
                class="thread-thumb"
                :src="thread.product?.image || DEFAULT_PRODUCT_IMAGE"
                :alt="thread.product?.title || '商品图片'"
                @error="handleProductImageError"
              />
              <div class="thread-copy">
                <div class="thread-top">
                  <strong>{{ thread.sellerName }}</strong>
                  <span class="thread-time">{{ formatRelativeTime(thread.updatedAt) }}</span>
                </div>
                <p class="thread-product">{{ thread.product?.title || '商品已下架或移除' }}</p>
                <p class="thread-snippet">
                  {{ thread.messages[thread.messages.length - 1]?.text || '' }}
                </p>
              </div>
              <span v-if="thread.unreadCount > 0" class="unread-dot" aria-label="未读消息">
                {{ thread.unreadCount }}
              </span>
            </button>
          </li>
        </ul>
        <p class="sidebar-footnote">
          在任意商品详情页点击「站内咨询 / 约面交」，即可发起新的校内面交会话。
        </p>
      </aside>

      <!-- 右侧当前会话区 -->
      <div v-if="activeThread" class="chat-workspace">
        <div class="chat-product-bar">
          <div class="chat-bar-nav">
            <button
              type="button"
              class="button button-small mobile-back"
              @click="mobileChatOpen = false"
            >
              <AppIcon name="arrow-left" :size="15" />
              返回会话
            </button>
            <RouterLink
              v-if="activeThread.product"
              class="button button-small mobile-view-link"
              :to="`/items/${activeThread.product.id}`"
            >
              查看商品
            </RouterLink>
          </div>

          <div class="chat-bar-product">
            <img
              class="bar-thumb"
              :src="activeThread.product?.image || DEFAULT_PRODUCT_IMAGE"
              :alt="activeThread.product?.title || '商品图片'"
              @error="handleProductImageError"
            />
            <div class="bar-info">
              <div class="bar-title-row">
                <strong>{{ activeThread.product?.title || '关联商品已失效' }}</strong>
                <ProductStatusBadge
                  v-if="activeThread.product"
                  :status="activeThread.product.status"
                />
              </div>
              <p v-if="activeThread.product" class="bar-meta">
                <span class="bar-price">¥{{ formatPrice(activeThread.product.price) }}</span>
                <span>· {{ activeThread.product.pickupLocation }}</span>
              </p>
            </div>
            <RouterLink
              v-if="activeThread.product"
              class="button button-small desktop-view-link"
              :to="`/items/${activeThread.product.id}`"
            >
              查看商品
            </RouterLink>
          </div>
        </div>

        <div ref="streamEl" class="message-stream" role="log" aria-live="polite">
          <div
            v-for="msg in activeThread.messages"
            :key="msg.id"
            class="msg-row"
            :class="'msg-' + msg.sender"
          >
            <p v-if="msg.type === 'system'" class="system-note">{{ msg.text }}</p>

            <div v-else-if="msg.type === 'meetup'" class="meetup-bubble">
              <div class="meetup-head">
                <AppIcon name="calendar" :size="15" />
                <strong>校内面交约定</strong>
              </div>
              <p><strong>时间：</strong>{{ msg.meetup?.timeSlot }}</p>
              <p><strong>地点：</strong>{{ msg.meetup?.location }}</p>
              <p v-if="msg.meetup?.note"><strong>备注：</strong>{{ msg.meetup.note }}</p>
              <span class="msg-time">{{ formatRelativeTime(msg.createdAt) }}</span>
            </div>

            <div v-else class="text-bubble">
              <span v-if="msg.sender === 'seller-demo'" class="sim-label">演示模拟回复</span>
              <p>{{ msg.text }}</p>
              <span class="msg-time">{{ formatRelativeTime(msg.createdAt) }}</span>
            </div>
          </div>
        </div>

        <!-- 快捷咨询 & 约定面交面板 -->
        <div class="composer-area">
          <div class="quick-bar">
            <button
              type="button"
              class="meetup-trigger"
              :disabled="activeThread.product?.status !== 'available'"
              @click="showMeetupForm = !showMeetupForm"
            >
              <AppIcon name="calendar" :size="14" />
              {{ showMeetupForm ? '收起面交约定' : '约定校内面交' }}
            </button>
            <div class="quick-prompts">
              <button
                v-for="prompt in QUICK_INQUIRY_PROMPTS"
                :key="prompt"
                type="button"
                class="prompt-chip"
                :disabled="!activeThread.product || activeThread.product.status === 'sold'"
                @click="submitText(prompt)"
              >
                {{ prompt }}
              </button>
            </div>
          </div>

          <form v-if="showMeetupForm" class="meetup-form" @submit.prevent="submitMeetup">
            <div class="meetup-fields">
              <label>
                <span>面交地点</span>
                <input
                  v-model="meetupLocation"
                  type="text"
                  required
                  placeholder="例如：图书馆东门"
                />
              </label>
              <label>
                <span>预约时段</span>
                <select v-model="meetupTime">
                  <option v-for="slot in MEETUP_TIME_SLOTS" :key="slot" :value="slot">
                    {{ slot }}
                  </option>
                </select>
              </label>
              <label class="meetup-note-field">
                <span>补充说明（可选）</span>
                <input v-model="meetupNote" type="text" placeholder="例如：带电脑现场试一下接口" />
              </label>
            </div>
            <div class="meetup-actions">
              <button type="submit" class="button button-small button-primary">发送面交约定</button>
              <button type="button" class="button button-small" @click="showMeetupForm = false">
                取消
              </button>
            </div>
          </form>

          <form class="composer-form" @submit.prevent="submitText()">
            <input
              v-model="draft"
              class="composer-input"
              type="text"
              :disabled="!activeThread.product || activeThread.product.status === 'sold'"
              :placeholder="
                !activeThread.product
                  ? '关联商品已失效，无法发送消息'
                  : activeThread.product.status === 'sold'
                    ? '该商品已售出，无法继续发起新交易咨询'
                    : '输入想了解的成色、细节或面交时间…'
              "
              aria-label="咨询消息输入框"
            />
            <button
              type="submit"
              class="button button-primary"
              :disabled="
                !draft.trim() || !activeThread.product || activeThread.product.status === 'sold'
              "
            >
              <AppIcon name="send" :size="15" />
              发送
            </button>
          </form>
        </div>
      </div>
    </div>

    <section v-else class="panel empty-state">
      <h2>还没有咨询会话</h2>
      <p>在任意商品详情页点击「站内咨询 / 约面交」，就能和卖家约定校内验货。</p>
      <RouterLink class="button button-primary" to="/">去商品广场逛逛</RouterLink>
    </section>
  </section>
</template>

<style scoped>
.messages-page {
  display: grid;
  gap: 14px;
}

.messages-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.messages-head h1 {
  margin: 0 0 3px;
}

.messages-head p {
  margin: 0;
  font-size: 0.88rem;
}

.demo-pill {
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  background: var(--tone-ochre-soft);
  color: var(--tone-ochre);
  font-size: 0.78rem;
  font-weight: 600;
}

.chat-shell {
  padding: 0;
  overflow: hidden;
  display: grid;
  grid-template-columns: 310px minmax(0, 1fr);
  min-height: 540px;
}

.thread-sidebar {
  border-right: 1px solid var(--border-subtle);
  background: #fbf9f5;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sidebar-title {
  padding: 13px 16px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--ink-secondary);
}

.thread-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
}

.sidebar-footnote {
  margin: 0;
  padding: 12px 14px;
  border-top: 1px solid var(--border-subtle);
  font-size: 0.76rem;
  color: var(--ink-tertiary);
  line-height: 1.5;
}

.thread-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 0;
  border-bottom: 1px solid #f0ebe2;
  background: transparent;
  text-align: left;
  position: relative;
}

.thread-item:hover {
  background: #f3eee5;
}

.thread-item.active {
  background: var(--bg-surface);
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.thread-thumb {
  width: 52px;
  height: 44px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  flex-shrink: 0;
  background: #ece7dd;
}

.thread-copy {
  min-width: 0;
  flex: 1;
}

.thread-top {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  align-items: baseline;
}

.thread-top strong {
  font-size: 0.88rem;
  color: var(--ink-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.thread-time {
  font-size: 0.72rem;
  color: var(--ink-tertiary);
  white-space: nowrap;
}

.thread-product {
  margin: 2px 0;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.thread-snippet {
  margin: 0;
  font-size: 0.78rem;
  color: var(--ink-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unread-dot {
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: var(--radius-pill);
  background: var(--color-primary);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.chat-workspace {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--bg-surface);
}

.chat-product-bar {
  display: grid;
  gap: 8px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: #fffdf9;
}

.chat-bar-nav {
  display: none;
}

.chat-bar-product {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.mobile-back,
.mobile-view-link {
  display: none;
}

.bar-thumb {
  width: 52px;
  height: 40px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  background: #ece7dd;
  flex-shrink: 0;
}

.bar-info {
  min-width: 0;
  flex: 1;
}

.bar-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bar-title-row strong {
  font-size: 0.94rem;
}

.bar-meta {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: var(--ink-secondary);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.bar-price {
  color: var(--color-price);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.message-stream {
  flex: 1;
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  max-height: 390px;
  background: #faf8f3;
}

.msg-row {
  display: flex;
}

.msg-system {
  justify-content: center;
}

.system-note {
  margin: 0;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--ink-secondary);
  font-size: 0.76rem;
  text-align: center;
  max-width: 85%;
}

.msg-buyer {
  justify-content: flex-end;
}

.msg-seller-demo {
  justify-content: flex-start;
}

.text-bubble,
.meetup-bubble {
  max-width: min(520px, 84%);
  padding: 10px 13px;
  border-radius: 12px;
  font-size: 0.9rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.text-bubble p,
.meetup-bubble p {
  margin: 0 0 4px;
}

.msg-buyer .text-bubble {
  background: var(--color-primary);
  color: #fff;
  border-bottom-right-radius: 3px;
}

.msg-seller-demo .text-bubble {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  color: var(--ink-primary);
  border-bottom-left-radius: 3px;
}

.sim-label {
  display: inline-block;
  margin-bottom: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--tone-pine);
  background: var(--tone-pine-soft);
  padding: 1px 6px;
  border-radius: 4px;
}

.meetup-bubble {
  background: var(--bg-warm-tint);
  border: 1px solid #e7cbb2;
  color: var(--ink-primary);
}

.meetup-head {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-primary);
  margin-bottom: 6px;
  font-size: 0.88rem;
}

.msg-time {
  display: block;
  margin-top: 3px;
  font-size: 0.7rem;
  opacity: 0.72;
}

.composer-area {
  border-top: 1px solid var(--border-subtle);
  padding: 10px 14px 14px;
  display: grid;
  gap: 10px;
  background: var(--bg-surface);
}

.quick-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.meetup-trigger {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 32px;
  padding: 0 11px;
  border-radius: var(--radius-pill);
  border: 1px solid #e5bfb2;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}

.quick-prompts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.prompt-chip {
  flex: 0 0 auto;
  min-height: 32px;
  padding: 0 10px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  color: var(--ink-secondary);
  font-size: 0.78rem;
  white-space: nowrap;
}

.prompt-chip:hover:not(:disabled) {
  border-color: var(--border-strong);
  color: var(--ink-primary);
}

.meetup-form {
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--bg-warm-tint);
  border: 1px solid #ead8c7;
  display: grid;
  gap: 10px;
}

.meetup-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.meetup-fields label {
  display: grid;
  gap: 4px;
  font-size: 0.8rem;
  font-weight: 600;
}

.meetup-note-field {
  grid-column: 1 / -1;
}

.meetup-fields input,
.meetup-fields select {
  min-height: 38px;
  padding: 6px 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  font-weight: 400;
}

.meetup-actions {
  display: flex;
  gap: 8px;
}

.composer-form {
  display: flex;
  gap: 8px;
}

.composer-input {
  flex: 1;
  min-width: 0;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  color: var(--ink-primary);
}

.composer-input:focus {
  border-color: var(--color-primary);
  outline: 2px solid rgba(201, 70, 36, 0.14);
}

@media (max-width: 820px) {
  .chat-shell {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }

  .chat-shell:not(.mobile-chat-open) .chat-workspace {
    display: none;
  }

  .chat-shell.mobile-chat-open .thread-sidebar {
    display: none;
  }

  .chat-bar-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .mobile-back,
  .mobile-view-link {
    display: inline-flex;
  }

  .desktop-view-link {
    display: none;
  }

  .chat-product-bar {
    padding: 10px 12px;
  }

  .meetup-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
