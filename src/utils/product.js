export const PRODUCT_CATEGORIES = [
  '教材书籍',
  '数码配件',
  '生活用品',
  '运动户外',
  '校园通勤',
  '文具考研',
  '服饰鞋包',
  '其他',
]

export const PRODUCT_CONDITIONS = ['全新', '九成新', '八成新', '七成新及以下']

export const PRODUCT_STATUSES = ['available', 'reserved', 'sold']

export const STATUS_LABELS = {
  available: '在售',
  reserved: '已预留',
  sold: '已售',
}

export const CAMPUS_ZONES = [
  '图书馆片区',
  '东区宿舍',
  '西区教学楼',
  '南门生活区',
  '体育馆片区',
  '研究生公寓',
]

export const CAMPUS_TOPICS = [
  {
    id: 'graduation',
    title: '毕业季清仓',
    subtitle: '离校急转好物，当面自提省心低价',
    tag: '毕业闲置',
    tone: 'terracotta',
  },
  {
    id: 'textbooks',
    title: '期末教材与考研',
    subtitle: '公共课、专业课教材与真题笔记',
    tag: '期末教材',
    tone: 'pine',
  },
  {
    id: 'dorm',
    title: '宿舍生活好物',
    subtitle: '台灯、收纳、小家电，开学拎包即用',
    tag: '宿舍好物',
    tone: 'ochre',
  },
  {
    id: 'digital',
    title: '学习数码外设',
    subtitle: '键盘、耳机、支架、电容笔现场验机',
    tag: '数码外设',
    tone: 'slate',
  },
]

export const HOT_SEARCH_TERMS = ['教材', '机械键盘', '台灯', '自行车', '计算器', '考研', '收纳']

export const DEFAULT_PRODUCT_IMAGE = `${import.meta.env.BASE_URL}images/placeholder.svg`

const textFields = ['title', 'category', 'condition', 'description', 'contact', 'pickupLocation']

export function inferCampusZone(pickupLocation = '') {
  const text = String(pickupLocation)
  if (/图书馆/.test(text)) return '图书馆片区'
  if (/东区|一食堂|二食堂|第一食堂|第二食堂|活动中心/.test(text)) return '东区宿舍'
  if (/教学楼|教[一二三四]|信息学院|校史馆/.test(text)) return '西区教学楼'
  if (/体育馆|操场|篮球/.test(text)) return '体育馆片区'
  if (/研究生/.test(text)) return '研究生公寓'
  if (/南门|艺术楼|西区/.test(text)) return '南门生活区'
  return '东区宿舍'
}

// 先验证完整对象，避免更新到一半才失败；与发布、编辑表单共用规则。
export function validateProductInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('商品数据格式不正确')
  }
  const result = {}
  for (const field of textFields) {
    if (typeof input[field] !== 'string' || !input[field].trim()) {
      throw new Error('请填写标题、分类、成色、描述、联系方式和交易地点')
    }
    result[field] = input[field].trim()
  }
  if (
    !['number', 'string'].includes(typeof input.price) ||
    String(input.price).trim() === '' ||
    !Number.isFinite(Number(input.price)) ||
    Number(input.price) < 0
  ) {
    throw new Error('价格必须是大于或等于 0 的有效数字')
  }
  result.price = Number(input.price)

  if (input.image != null && typeof input.image !== 'string') {
    throw new Error('商品图片必须是路径或图片地址')
  }

  let normalizedImages = []
  if (input.images != null) {
    if (!Array.isArray(input.images)) {
      throw new Error('商品图片列表格式不正确')
    }
    normalizedImages = input.images
      .filter((src) => typeof src === 'string' && src.trim())
      .map((src) => src.trim())
      .slice(0, 4)
  }

  const trimmedImage = input.image?.trim() || ''
  if (trimmedImage) {
    result.image = trimmedImage
    if (!normalizedImages.length) {
      normalizedImages = [trimmedImage]
    } else if (normalizedImages[0] !== trimmedImage) {
      normalizedImages = [
        trimmedImage,
        ...normalizedImages.filter((s) => s !== trimmedImage),
      ].slice(0, 4)
    }
  } else if (normalizedImages.length) {
    result.image = normalizedImages[0]
  } else {
    result.image = DEFAULT_PRODUCT_IMAGE
    normalizedImages = [DEFAULT_PRODUCT_IMAGE]
  }
  result.images = normalizedImages

  if (input.originalPrice != null && String(input.originalPrice).trim() !== '') {
    const num = Number(input.originalPrice)
    if (!Number.isFinite(num) || num < 0) {
      throw new Error('原价必须是大于或等于 0 的有效数字')
    }
    result.originalPrice = num
  } else {
    result.originalPrice = null
  }

  result.negotiable = Boolean(input.negotiable)
  result.campusZone =
    typeof input.campusZone === 'string' && input.campusZone.trim()
      ? input.campusZone.trim()
      : inferCampusZone(result.pickupLocation)
  result.sellReason = typeof input.sellReason === 'string' ? input.sellReason.trim() : ''
  result.usageDetail = typeof input.usageDetail === 'string' ? input.usageDetail.trim() : ''

  if (typeof input.sellerName === 'string' && input.sellerName.trim()) {
    result.sellerName = input.sellerName.trim()
  }
  if (typeof input.sellerDept === 'string' && input.sellerDept.trim()) {
    result.sellerDept = input.sellerDept.trim()
  }
  if (Array.isArray(input.tags)) {
    result.tags = [
      ...new Set(input.tags.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim())),
    ].slice(0, 5)
  } else {
    result.tags = []
  }

  return result
}

export function formatPrice(price) {
  return Number(price).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatShortPrice(price) {
  const n = Number(price)
  if (!Number.isFinite(n)) return '0'
  return Number.isInteger(n)
    ? n.toLocaleString('zh-CN')
    : n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '日期未知' : date.toLocaleDateString('zh-CN')
}

export function formatRelativeTime(value) {
  const ts = Date.parse(value)
  if (Number.isNaN(ts)) return '近期发布'
  const diffMs = Date.now() - ts
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return '刚刚'
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小时前`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay <= 7) return `${diffDay} 天前`
  const date = new Date(ts)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function sellerInitial(name = '同学') {
  const cleaned = String(name || '同学').trim()
  return cleaned ? cleaned[0] : '同'
}

export function sellerTone(ownerId = 'user_001') {
  const palette = ['#C8532E', '#255F4E', '#9C6B21', '#455A75', '#7B4C6D', '#4F6D45']
  let sum = 0
  for (const ch of String(ownerId)) sum += ch.charCodeAt(0)
  return palette[sum % palette.length]
}

export function handleProductImageError(event) {
  const image = event.target
  if (image.dataset.fallbackApplied) return
  image.dataset.fallbackApplied = 'true'
  image.src = DEFAULT_PRODUCT_IMAGE
}
