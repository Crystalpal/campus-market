export const PRODUCT_CATEGORIES = ['教材书籍', '数码配件', '生活用品', '运动户外', '其他']
export const PRODUCT_CONDITIONS = ['全新', '九成新', '八成新', '七成新及以下']
export const DEFAULT_PRODUCT_IMAGE = `${import.meta.env.BASE_URL}images/placeholder.svg`

const textFields = ['title', 'category', 'condition', 'description', 'contact', 'pickupLocation']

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
  result.image = input.image?.trim() || DEFAULT_PRODUCT_IMAGE
  return result
}

export function formatPrice(price) {
  return Number(price).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '日期未知' : date.toLocaleDateString('zh-CN')
}

export function handleProductImageError(event) {
  const image = event.target
  if (image.dataset.fallbackApplied) return
  image.dataset.fallbackApplied = 'true'
  image.src = DEFAULT_PRODUCT_IMAGE
}
