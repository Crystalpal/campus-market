import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { CURRENT_USER_ID } from '../data/mockProducts.js'
import { useProductStore } from './product.js'

export const MESSAGES_KEY = 'campus-market-messages'

export const QUICK_INQUIRY_PROMPTS = ['这件物品还在吗？', '能小刀一点吗？', '今天方便校内面交吗？']

export const MEETUP_TIME_SLOTS = [
  '今天 12:20（午休）',
  '今天 18:10（晚饭后）',
  '明天 12:15（午休）',
  '明天 17:40（下课后）',
  '本周末灵活时间',
]

function makeMsgId() {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function buildSeedThreads() {
  return [
    {
      id: 'thread_product_004',
      productId: 'product_004',
      sellerId: 'user_003',
      sellerName: '林同学 · 计科22级',
      unreadCount: 1,
      updatedAt: '2026-12-16T11:25:00+08:00',
      meetupProposal: null,
      messages: [
        {
          id: 'msg_seed_001',
          sender: 'buyer',
          type: 'text',
          text: '同学你好，请问这把 87 键机械键盘是什么轴体呀？宿舍晚上打字吵吗？',
          createdAt: '2026-12-16T11:18:00+08:00',
        },
        {
          id: 'msg_seed_002',
          sender: 'seller-demo',
          type: 'text',
          text: '是茶轴，声音比青轴轻很多，宿舍用完全没问题。键帽刚拆下来洗过，方便的话可以约在大学生活动中心一楼当面试打一下。',
          createdAt: '2026-12-16T11:25:00+08:00',
        },
      ],
    },
    {
      id: 'thread_product_008',
      productId: 'product_008',
      sellerId: 'user_005',
      sellerName: '周学姐 · 数学22级',
      unreadCount: 0,
      updatedAt: '2026-12-15T19:40:00+08:00',
      meetupProposal: {
        location: '图书馆南门台阶',
        timeSlot: '明天 12:15（午休）',
        note: '现场翻看一下习题全解成色',
        status: 'proposed',
      },
      messages: [
        {
          id: 'msg_seed_003',
          sender: 'buyer',
          type: 'text',
          text: '学姐好，同济高数第七版这套带习题全解还在吗？',
          createdAt: '2026-12-15T19:30:00+08:00',
        },
        {
          id: 'msg_seed_004',
          sender: 'seller-demo',
          type: 'text',
          text: '还在的，三本都整理好了，午休去图书馆顺路就能带给你看。',
          createdAt: '2026-12-15T19:35:00+08:00',
        },
        {
          id: 'msg_seed_005',
          sender: 'buyer',
          type: 'meetup',
          text: '发起校内面交约定：明天 12:15（午休） · 图书馆南门台阶',
          meetup: {
            location: '图书馆南门台阶',
            timeSlot: '明天 12:15（午休）',
            note: '现场翻看一下习题全解成色',
            status: 'proposed',
          },
          createdAt: '2026-12-15T19:40:00+08:00',
        },
      ],
    },
  ]
}

function generateSimulatedReply(product, userText, meetup) {
  const loc = product?.pickupLocation || '学校图书馆门口'
  if (meetup) {
    return `收到你的面交预约！${meetup.timeSlot} 在「${meetup.location}」可以的，届时当面验货再确认即可。（本地演示模拟回复）`
  }
  if (product?.status === 'sold') {
    return '这件物品已经出给其他同学啦，可以去广场看看同分类的其他闲置～（本地演示模拟回复）'
  }
  if (product?.status === 'reserved') {
    return '目前有同学预约了面交，暂时预留中。如果对方取消我会第一时间重新上架，你可以先点收藏留意。（本地演示模拟回复）'
  }
  if (/小刀|便宜|议价|最低|优惠/.test(userText)) {
    if (product?.negotiable) {
      const target = Math.max(0, Math.round(Number(product.price || 0) * 0.9))
      return `同校自提的话可以小刀到 ¥${target} 左右，咱们约在「${loc}」当面看实物没问题再成交。（本地演示模拟回复）`
    }
    return `定价已经比较实在啦，暂不议价哦。成色很靠谱，欢迎在「${loc}」当面验货。（本地演示模拟回复）`
  }
  if (/在吗|还在|可买|出掉/.test(userText)) {
    return `还在的！目前闲置在宿舍，随时可以约「${loc}」当面看货。（本地演示模拟回复）`
  }
  if (/成色|瑕疵|细节|多久|用/.test(userText)) {
    const detail = product?.usageDetail || '平时爱惜使用，功能一切正常'
    return `${detail}。校内交易建议直接约在「${loc}」现场检查，满意再拿走。（本地演示模拟回复）`
  }
  return `收到你的留言！这件物品支持在「${loc}」校内当面交易，你可以直接点下方「约定校内面交」选个合适的时间。（本地演示模拟回复）`
}

function loadThreads() {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY)
    if (raw === null) return buildSeedThreads()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return buildSeedThreads()
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.productId === 'string' &&
        Array.isArray(item.messages),
    )
  } catch {
    return buildSeedThreads()
  }
}

export const useMessagesStore = defineStore('messages', () => {
  const productStore = useProductStore()
  const threads = ref(loadThreads())
  const error = ref('')

  function save() {
    try {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(threads.value))
      error.value = ''
      return true
    } catch {
      error.value = '消息记录未能写入本地存储，仅在当前页面有效，请释放存储空间后重试。'
      return false
    }
  }

  const sortedThreads = computed(() =>
    [...threads.value]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .map((thread) => ({
        ...thread,
        product: productStore.getProductById(thread.productId) || null,
      })),
  )

  const totalUnread = computed(() =>
    threads.value.reduce((sum, thread) => sum + (Number(thread.unreadCount) || 0), 0),
  )

  function getThreadById(threadId) {
    return threads.value.find((t) => t.id === threadId)
  }

  function getThreadByProductId(productId) {
    return threads.value.find((t) => t.productId === productId)
  }

  function markThreadRead(threadId) {
    const thread = getThreadById(threadId)
    if (!thread || !thread.unreadCount) return
    thread.unreadCount = 0
    save()
  }

  function openOrCreateThread(product) {
    if (!product || !product.id) return null
    let thread = getThreadByProductId(product.id)
    const current = productStore.getProductById(product.id)
    if (!current || current.ownerId === CURRENT_USER_ID || (current.status === 'sold' && !thread))
      return null
    if (!thread) {
      const now = new Date().toISOString()
      const isOwn = product.ownerId === CURRENT_USER_ID
      thread = {
        id: `thread_${product.id}`,
        productId: product.id,
        sellerId: product.ownerId,
        sellerName: product.sellerName || (isOwn ? '我（演示用户）' : '同校演示卖家'),
        unreadCount: 0,
        updatedAt: now,
        meetupProposal: null,
        messages: [
          {
            id: makeMsgId(),
            sender: 'system',
            type: 'system',
            text: `已建立关于「${product.title}」的本地咨询会话。所有消息保存在当前浏览器，模拟卖家回复仅用于课程演示。`,
            createdAt: now,
          },
        ],
      }
      threads.value.unshift(thread)
      save()
    } else if (thread.unreadCount > 0) {
      thread.unreadCount = 0
      save()
    }
    return thread
  }

  function sendMessage(threadId, rawText) {
    const text = String(rawText || '').trim()
    if (!text || text.length > 1000) return false
    const thread = getThreadById(threadId)
    if (!thread) return false

    const product = productStore.getProductById(thread.productId)
    if (!product || product.status === 'sold') return false
    const now = new Date().toISOString()
    thread.messages.push({
      id: makeMsgId(),
      sender: 'buyer',
      type: 'text',
      text,
      createdAt: now,
    })
    thread.updatedAt = now

    if (product?.ownerId !== CURRENT_USER_ID) {
      const replyTime = new Date(Date.now() + 1000).toISOString()
      thread.messages.push({
        id: makeMsgId(),
        sender: 'seller-demo',
        type: 'text',
        text: generateSimulatedReply(product, text, null),
        createdAt: replyTime,
      })
      thread.updatedAt = replyTime
    }

    save()
    return true
  }

  function sendMeetupProposal(threadId, { location, timeSlot, note = '' }) {
    const thread = getThreadById(threadId)
    if (!thread) return false
    const cleanLocation = String(location || '').trim()
    const cleanTime = String(timeSlot || '').trim()
    if (!cleanLocation || cleanLocation.length > 100 || !MEETUP_TIME_SLOTS.includes(cleanTime))
      return false

    const product = productStore.getProductById(thread.productId)
    if (!product || product.status !== 'available') return false
    const meetup = {
      location: cleanLocation,
      timeSlot: cleanTime,
      note: String(note || '').trim(),
      status: 'proposed',
    }
    const now = new Date().toISOString()
    thread.meetupProposal = meetup
    thread.messages.push({
      id: makeMsgId(),
      sender: 'buyer',
      type: 'meetup',
      text: `发起校内面交约定：${cleanTime} · ${cleanLocation}`,
      meetup,
      createdAt: now,
    })
    thread.updatedAt = now

    if (product?.ownerId !== CURRENT_USER_ID) {
      const replyTime = new Date(Date.now() + 1000).toISOString()
      thread.messages.push({
        id: makeMsgId(),
        sender: 'seller-demo',
        type: 'text',
        text: generateSimulatedReply(product, '', meetup),
        createdAt: replyTime,
      })
      thread.updatedAt = replyTime
    }

    save()
    return true
  }

  function resetDemoThreads() {
    threads.value = buildSeedThreads()
    save()
  }

  return {
    threads,
    sortedThreads,
    totalUnread,
    error,
    save,
    getThreadById,
    getThreadByProductId,
    markThreadRead,
    openOrCreateThread,
    sendMessage,
    sendMeetupProposal,
    resetDemoThreads,
  }
})
