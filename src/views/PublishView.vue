<!--
  PublishView.vue —— C 的交付：商品发布 + 编辑
  路由：/publish（发布）      /publish?edit=商品id（编辑）
  依据：《校园二手交易平台 ABC 开发协作手册》第 06、07 节 + 第 08 节统一 Store 约定

  依赖（归 D 维护，本组件只读不改）：
    @/stores/product.js  useProductStore()
      products / currentUserId / getProductById(id) / addProduct(input)
      updateProduct(id, patch) / persistenceError / saveProducts()
    @/utils/product.js   PRODUCT_CATEGORIES、PRODUCT_CONDITIONS
  全局样式类：panel、button、button-primary、muted、empty-state

  两条硬约束（手册 06 节）：
    1. 图片必须用 FileReader 转成 data URL 后再保存；禁止把 URL.createObjectURL 的临时 blob 地址存成商品图片。
    2. 保存失败时保留表单并提示“仅当前页面有效”；重试时先把最新表单同步到同一件商品再 saveProducts()，绝不重复 addProduct。
-->
<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '@/stores/product.js'
import { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } from '@/utils/product.js'

/* ---------------------------------------------------------------- 常量 */

const MAX_IMAGE_SIZE = 500 * 1024 // 500KB，手册建议的页面规则，界面上要注明
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/

/* ---------------------------------------------------------------- 基础 */

const route = useRoute()
const router = useRouter()
const store = useProductStore()

/** 分类 / 成色既可能是字符串数组，也可能是 { value, label } 对象数组，这里统一成 { value, label } */
function normalizeOptions(source) {
  if (!Array.isArray(source)) return []
  return source
    .map((item) => {
      if (typeof item === 'string') return { value: item, label: item }
      if (item && typeof item === 'object') {
        const value = item.value ?? item.id ?? item.name ?? item.label ?? ''
        const label = item.label ?? item.name ?? item.title ?? String(value)
        return { value: String(value), label: String(label) }
      }
      return { value: String(item), label: String(item) }
    })
    .filter((option) => option.value !== '')
}

const categoryOptions = normalizeOptions(PRODUCT_CATEGORIES)
const conditionOptions = normalizeOptions(PRODUCT_CONDITIONS)

const defaultCategory = categoryOptions[0]?.value ?? ''
const defaultCondition = conditionOptions[0]?.value ?? ''

/* ---------------------------------------------------------------- 路由 */

const editingId = computed(() => {
  const query = route.query.edit
  const value = Array.isArray(query) ? query[0] : query
  return typeof value === 'string' ? value.trim() : ''
})

const isEditMode = computed(() => editingId.value !== '')

const editingProduct = computed(() =>
  isEditMode.value ? store.getProductById(editingId.value) : undefined,
)

/** 'missing' 商品不存在；'forbidden' 不是当前演示用户的商品（手册 07 节：仅界面约束，不是真实鉴权） */
const unavailableReason = computed(() => {
  if (!isEditMode.value) return ''
  if (!editingProduct.value) return 'missing'
  if (editingProduct.value.ownerId !== store.currentUserId) return 'forbidden'
  return ''
})

/* ---------------------------------------------------------------- 表单 */

function emptyForm() {
  return {
    title: '',
    price: '',
    category: defaultCategory,
    condition: defaultCondition,
    description: '',
    image: '',
    contact: '',
    pickupLocation: '',
  }
}

const form = reactive(emptyForm())
const fieldErrors = reactive({})
const imageError = ref('')
const imageInput = ref(null)
/** 图片「读取 + 解码」进行中：期间禁止提交和重试保存，按钮和函数内部双重拦截 */
const imageProcessing = ref(false)
/** 图片“读取 + 解码”的令牌：切换模式、清除、重新选择时递增，旧回调一律作废，避免旧图串进新表单 */
let imageReadToken = 0
/** 编辑模式下商品原有的分类 / 成色：可能是历史扩展值，不在当前枚举里也要允许原样保留 */
const originalCategory = ref('')
const originalCondition = ref('')

const message = ref('')
const messageLevel = ref('error') // error | warning | success
const submitting = ref(false)
const retrying = ref(false)
/** 非空表示“数据已在内存里，但没能持久化”，此时不允许再次提交，只能重试保存 */
const pendingSave = ref(null)

const hasPendingSave = computed(() => Boolean(pendingSave.value))

/** 编辑模式下，商品原来的分类若不是当前枚举值，就作为「保留原值」选项，不强迫用户为了改标题而重选 */
const legacyCategory = computed(() => {
  if (!isEditMode.value || !originalCategory.value) return ''
  return categoryOptions.some((option) => option.value === originalCategory.value)
    ? ''
    : originalCategory.value
})

const legacyCondition = computed(() => {
  if (!isEditMode.value || !originalCondition.value) return ''
  return conditionOptions.some((option) => option.value === originalCondition.value)
    ? ''
    : originalCondition.value
})

const submitLabel = computed(() => {
  if (submitting.value) return isEditMode.value ? '保存中…' : '发布中…'
  return isEditMode.value ? '保存修改' : '发布商品'
})

/* ---------------------------------------------------------------- 提示 */

function showMessage(text, level = 'error') {
  message.value = text
  messageLevel.value = level
}

function clearFeedback() {
  message.value = ''
  messageLevel.value = 'error'
}

function clearFieldError(field) {
  if (fieldErrors[field]) delete fieldErrors[field]
}

function clearAllFieldErrors() {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
}

/* ---------------------------------------------------------------- 回填 */

function fillForm(product) {
  form.title = product.title ?? ''
  form.price = product.price === 0 || product.price ? String(product.price) : ''
  form.category = product.category ?? defaultCategory
  form.condition = product.condition ?? defaultCondition
  form.description = product.description ?? ''
  form.image = product.image ?? ''
  form.contact = product.contact ?? ''
  form.pickupLocation = product.pickupLocation ?? ''
  originalCategory.value = product.category ?? ''
  originalCondition.value = product.condition ?? ''
}

/** 发布 / 编辑模式切换、编辑 id 变化时重建表单，避免残留上一次的数据 */
function loadFromRoute() {
  clearFeedback()
  clearAllFieldErrors()
  imageError.value = ''
  cancelImageTask() // 让还在读取/解码中的旧图片作废
  originalCategory.value = ''
  originalCondition.value = ''
  pendingSave.value = null
  if (imageInput.value) imageInput.value.value = ''

  if (!isEditMode.value) {
    Object.assign(form, emptyForm())
    return
  }

  const product = store.getProductById(editingId.value)
  if (!product || product.ownerId !== store.currentUserId) {
    Object.assign(form, emptyForm())
    return
  }

  Object.assign(form, emptyForm())
  fillForm(product)
}

watch(editingId, loadFromRoute, { immediate: true })

/* ---------------------------------------------------------------- 图片 */

function fileExtension(name) {
  return (
    String(name || '')
      .split('.')
      .pop()
      ?.toLowerCase() ?? ''
  )
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** 开始一次图片任务：先换令牌让所有旧回调失效，再进入“处理中”状态 */
function beginImageTask() {
  imageReadToken += 1
  imageProcessing.value = true
  return imageReadToken
}

/** 结束一次图片任务：令牌已过期就什么都不改（旧回调不能影响当前图片） */
function finishImageTask(token) {
  if (token !== imageReadToken) return false
  imageProcessing.value = false
  return true
}

/** 取消图片任务：清除、切换路由、组件卸载时调用 */
function cancelImageTask() {
  imageReadToken += 1
  imageProcessing.value = false
}

function onImageChange(event) {
  const input = event.target
  const file = input.files?.[0]
  imageError.value = ''

  // 读完就清空 input，保证再次选择同一张图也能触发 change
  input.value = ''

  // 令牌在格式/大小校验之前就更新：重新选了不合法文件，之前那次读取也必须作废
  const token = beginImageTask()

  if (!file) {
    finishImageTask(token)
    return
  }

  const typeOk = ACCEPTED_TYPES.includes(file.type)
  const extOk = ACCEPTED_EXTENSIONS.includes(fileExtension(file.name))
  if (!typeOk && !extOk) {
    finishImageTask(token)
    imageError.value = '仅支持 JPEG、PNG、WebP 格式的图片'
    return
  }

  if (file.size > MAX_IMAGE_SIZE) {
    finishImageTask(token)
    imageError.value = `图片 ${formatSize(file.size)}，超过单张 500KB 限制，请压缩后重新选择`
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (token !== imageReadToken) return // 过期回调：直接丢弃，也不改 imageProcessing
    const result = reader.result
    if (typeof result !== 'string' || !result.startsWith('data:')) {
      if (finishImageTask(token)) imageError.value = '图片读取失败，请重新选择'
      return
    }
    verifyImage(result, token)
  }
  reader.onerror = () => {
    if (finishImageTask(token)) imageError.value = '图片读取失败，请重新选择'
  }
  reader.readAsDataURL(file)
}

/**
 * 解码验证：损坏的 PNG 也能被 FileReader 读成 data URL，但浏览器解码会失败。
 * 只有真正解码成功才写进表单；失败时保留原来那张有效图片。
 */
function verifyImage(dataUrl, token) {
  const probe = new Image()
  const timer = setTimeout(() => {
    if (token !== imageReadToken) return
    imageProcessing.value = false
    imageError.value = '图片处理超时，请重新选择'
  }, 10000)

  probe.onload = () => {
    clearTimeout(timer)
    if (!finishImageTask(token)) return
    form.image = dataUrl // 只有 data URL 才能持久化，blob: 地址刷新后会失效
    imageError.value = ''
  }
  probe.onerror = () => {
    clearTimeout(timer)
    if (!finishImageTask(token)) return
    imageError.value = '图片无法解码（文件可能已损坏），请重新选择；已保留原来的图片'
  }
  probe.src = dataUrl
}

function clearImage() {
  cancelImageTask() // 作废正在读取的图片，避免清空后又被旧回调填回来
  form.image = ''
  imageError.value = ''
  if (imageInput.value) imageInput.value.value = ''
}

// 组件卸载（离开页面）时让所有未完成的图片回调失效
onBeforeUnmount(() => {
  cancelImageTask()
})

/* ---------------------------------------------------------------- 校验 */

function validate() {
  clearAllFieldErrors()

  if (!form.title.trim()) fieldErrors.title = '请填写商品标题'

  const priceText = String(form.price ?? '').trim()
  if (!priceText) {
    // 关键：空字符串不能因为 Number('') === 0 而当成免费通过
    fieldErrors.price = '请填写商品价格，免费商品请填 0'
  } else if (!PRICE_PATTERN.test(priceText)) {
    fieldErrors.price = '价格需为不小于 0 的数字，最多两位小数'
  } else if (!Number.isFinite(Number(priceText)) || Number(priceText) < 0) {
    fieldErrors.price = '价格需为不小于 0 的数字'
  }

  const categoryValid =
    categoryOptions.some((option) => option.value === form.category) ||
    (Boolean(legacyCategory.value) && form.category === legacyCategory.value)
  if (!categoryValid) fieldErrors.category = '请选择商品分类'

  const conditionValid =
    conditionOptions.some((option) => option.value === form.condition) ||
    (Boolean(legacyCondition.value) && form.condition === legacyCondition.value)
  if (!conditionValid) fieldErrors.condition = '请选择商品成色'
  if (!form.description.trim()) fieldErrors.description = '请填写商品描述'
  if (!form.contact.trim()) fieldErrors.contact = '请填写联系方式（演示时用虚构信息）'
  if (!form.pickupLocation.trim()) fieldErrors.pickupLocation = '请填写交易地点'

  return Object.keys(fieldErrors).length === 0
}

/* ---------------------------------------------------------------- 提交 */

function buildPayload() {
  return {
    title: String(form.title ?? '').trim(),
    price: String(form.price ?? '').trim(),
    category: form.category,
    condition: form.condition,
    description: String(form.description ?? '').trim(),
    image: form.image,
    contact: String(form.contact ?? '').trim(),
    pickupLocation: String(form.pickupLocation ?? '').trim(),
  }
}

async function handleSubmit() {
  if (submitting.value || hasPendingSave.value) return
  // 按钮会被禁用，这里再拦一次，防止回车提交等方式绕过
  if (imageProcessing.value) {
    showMessage('图片还在处理中，请等预览出现后再提交', 'warning')
    return
  }
  clearFeedback()

  if (!validate()) {
    showMessage('请先修正表单中标红的问题', 'error')
    return
  }

  submitting.value = true
  try {
    const payload = buildPayload()

    if (isEditMode.value) {
      const updated = store.updateProduct(editingId.value, payload)
      if (!updated) {
        showMessage('商品不存在或已失效，无法保存修改', 'error')
        return
      }
      if (store.persistenceError) {
        pendingSave.value = { id: editingId.value }
        showMessage('修改仅当前页面有效。可以先继续修改表单，再点「重试保存」', 'warning')
        return
      }
      showMessage('修改已保存', 'success')
      await router.push(`/items/${editingId.value}`)
      return
    }

    const created = store.addProduct(payload)
    if (!created || !created.id) {
      showMessage('发布失败，请检查表单内容后重试', 'error')
      return
    }
    if (store.persistenceError) {
      pendingSave.value = { id: created.id }
      showMessage(
        '商品已加入列表，但仅当前页面有效。可以先继续修改表单，再点「重试保存」',
        'warning',
      )
      return
    }
    showMessage('发布成功，正在跳转到商品详情', 'success')
    await router.push(`/items/${created.id}`)
  } catch (error) {
    showMessage(error?.message || '保存失败，请稍后重试', 'error')
  } finally {
    submitting.value = false
  }
}

/**
 * persistenceError 非空时的重试（手册 06 节 + D 的评审意见）：
 * 1) 先用当前表单内容 updateProduct 同一件商品，保证“重试保存的是最新输入”而不是第一次提交的数据；
 * 2) 再调 store.saveProducts() 重新持久化；
 * 3) 全程不调用 addProduct，绝不会重复建商品。
 */
async function retryPersist() {
  if (!pendingSave.value || retrying.value) return
  if (imageProcessing.value) {
    showMessage('图片还在处理中，请等预览出现后再重试保存', 'warning')
    return
  }
  if (!validate()) {
    showMessage('请先修正表单中标红的问题，再点「重试保存」', 'error')
    return
  }
  const id = pendingSave.value.id
  retrying.value = true
  try {
    const updated = store.updateProduct(id, buildPayload())
    if (!updated) {
      showMessage('这件商品已不存在，无法重试保存', 'error')
      return
    }
    const ok = await store.saveProducts()
    if (ok) {
      pendingSave.value = null
      showMessage('已重新保存成功', 'success')
      await router.push(`/items/${id}`)
    } else {
      showMessage('仍然无法保存，请压缩或移除图片、释放浏览器存储后再重试', 'warning')
    }
  } catch (error) {
    showMessage(error?.message || '保存失败，请稍后重试', 'error')
  } finally {
    retrying.value = false
  }
}

function handleCancel() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}
</script>

<template>
  <section class="publish">
    <header class="publish-head">
      <p class="eyebrow">{{ isEditMode ? '编辑商品' : '发布商品' }}</p>
      <h1 class="publish-title">{{ isEditMode ? '编辑商品信息' : '发布一件二手商品' }}</h1>
      <p class="muted">
        {{
          isEditMode
            ? '修改后点击「保存修改」，商品广场、详情和我的发布会同步更新。'
            : '填写完整信息后发布；发布成功后可在商品广场和「我的发布」中查看。'
        }}
      </p>
    </header>

    <!-- 编辑模式下商品不存在 / 不是本人的商品 -->
    <div v-if="isEditMode && unavailableReason" class="panel empty-state">
      <p class="empty-title">
        {{ unavailableReason === 'missing' ? '商品不存在或已失效' : '无法编辑这件商品' }}
      </p>
      <p class="muted">
        {{
          unavailableReason === 'missing'
            ? '该商品可能已被删除，请返回商品广场重新选择。'
            : '当前只能编辑自己发布的商品（演示用户 ' +
              store.currentUserId +
              '），此处仅为界面约束，不是真实鉴权。'
        }}
      </p>
      <RouterLink class="button button-primary" to="/">返回商品广场</RouterLink>
    </div>

    <form v-else class="panel publish-form" novalidate @submit.prevent="handleSubmit">
      <div class="field">
        <label class="field-label" for="product-title"
          >商品标题 <span class="required">*</span></label
        >
        <input
          id="product-title"
          v-model="form.title"
          class="control"
          :class="{ 'is-invalid': fieldErrors.title }"
          type="text"
          autocomplete="off"
          placeholder="例如：数据结构（C 语言版）第 3 版"
          @input="clearFieldError('title')"
        />
        <p v-if="fieldErrors.title" class="field-error">{{ fieldErrors.title }}</p>
      </div>

      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="product-price"
            >价格（元） <span class="required">*</span></label
          >
          <input
            id="product-price"
            v-model="form.price"
            class="control"
            :class="{ 'is-invalid': fieldErrors.price }"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="例如：25，免费填 0"
            @input="clearFieldError('price')"
          />
          <p v-if="fieldErrors.price" class="field-error">{{ fieldErrors.price }}</p>
        </div>

        <div class="field">
          <label class="field-label" for="product-category"
            >分类 <span class="required">*</span></label
          >
          <select
            id="product-category"
            v-model="form.category"
            class="control"
            :class="{ 'is-invalid': fieldErrors.category }"
            @change="clearFieldError('category')"
          >
            <option v-for="option in categoryOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
            <option v-if="legacyCategory" :value="legacyCategory">
              保留原分类：{{ legacyCategory }}
            </option>
          </select>
          <p v-if="fieldErrors.category" class="field-error">{{ fieldErrors.category }}</p>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="product-condition"
          >成色 <span class="required">*</span></label
        >
        <select
          id="product-condition"
          v-model="form.condition"
          class="control"
          :class="{ 'is-invalid': fieldErrors.condition }"
          @change="clearFieldError('condition')"
        >
          <option v-for="option in conditionOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
          <option v-if="legacyCondition" :value="legacyCondition">
            保留原成色：{{ legacyCondition }}
          </option>
        </select>
        <p v-if="fieldErrors.condition" class="field-error">{{ fieldErrors.condition }}</p>
      </div>

      <div class="field">
        <span class="field-label">商品图片</span>
        <div class="image-row">
          <div class="image-preview">
            <img v-if="form.image" :src="form.image" alt="商品图片预览" />
            <span v-else class="image-placeholder">未选择图片<br />将使用占位图</span>
          </div>
          <div class="image-actions">
            <input
              id="product-image"
              ref="imageInput"
              class="file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              @change="onImageChange"
            />
            <div class="image-buttons">
              <label class="button" for="product-image">{{
                form.image ? '替换图片' : '选择图片'
              }}</label>
              <button v-if="form.image" class="button" type="button" @click="clearImage">
                清除图片
              </button>
            </div>
            <p v-if="imageProcessing" class="muted hint" role="status">图片读取/解码中，请稍候…</p>
            <p class="muted hint">
              支持 JPEG、PNG、WebP，单张原文件不超过 500KB；超出请先压缩。图片会转成 data URL
              保存在浏览器本地，刷新后仍可用。
            </p>
            <p v-if="imageError" class="field-error">{{ imageError }}</p>
          </div>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="product-description">
          商品描述 <span class="required">*</span>
        </label>
        <textarea
          id="product-description"
          v-model="form.description"
          class="control"
          :class="{ 'is-invalid': fieldErrors.description }"
          rows="5"
          placeholder="写清版本、使用情况、有无笔记或破损等"
          @input="clearFieldError('description')"
        ></textarea>
        <p v-if="fieldErrors.description" class="field-error">{{ fieldErrors.description }}</p>
      </div>

      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="product-contact">
            联系方式 <span class="required">*</span>
          </label>
          <input
            id="product-contact"
            v-model="form.contact"
            class="control"
            :class="{ 'is-invalid': fieldErrors.contact }"
            type="text"
            autocomplete="off"
            placeholder="演示用虚构联系方式，例如 微信 demo_001"
            @input="clearFieldError('contact')"
          />
          <p v-if="fieldErrors.contact" class="field-error">{{ fieldErrors.contact }}</p>
        </div>

        <div class="field">
          <label class="field-label" for="product-location">
            交易地点 <span class="required">*</span>
          </label>
          <input
            id="product-location"
            v-model="form.pickupLocation"
            class="control"
            :class="{ 'is-invalid': fieldErrors.pickupLocation }"
            type="text"
            autocomplete="off"
            placeholder="例如：图书馆东门"
            @input="clearFieldError('pickupLocation')"
          />
          <p v-if="fieldErrors.pickupLocation" class="field-error">
            {{ fieldErrors.pickupLocation }}
          </p>
        </div>
      </div>

      <p
        v-if="message && !hasPendingSave"
        class="feedback"
        :class="'feedback-' + messageLevel"
        role="status"
      >
        {{ message }}
      </p>

      <div v-if="hasPendingSave" class="pending">
        <p class="feedback feedback-warning" role="alert">{{ message }}</p>
        <p class="muted hint">
          可以继续修改表单；点「重试保存」只会更新这一件商品并重试写入，不会重复创建。
        </p>
        <div class="form-actions">
          <button
            class="button button-primary"
            type="button"
            :disabled="retrying || imageProcessing"
            @click="retryPersist"
          >
            {{ retrying ? '保存中…' : '重试保存' }}
          </button>
          <button class="button" type="button" @click="handleCancel">放弃并返回</button>
        </div>
      </div>

      <div v-else class="form-actions">
        <button
          class="button button-primary"
          type="submit"
          :disabled="submitting || imageProcessing"
        >
          {{ submitLabel }}
        </button>
        <button class="button" type="button" @click="handleCancel">取消</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.publish {
  display: grid;
  gap: 14px;
  max-width: 820px;
  min-width: 0;
}

.publish-head {
  display: grid;
  gap: 6px;
}

.eyebrow {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #6b7a8d;
}

.publish-title {
  margin: 0;
  font-size: 22px;
  line-height: 1.3;
  color: #1f3d5a;
}

.publish-form {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  min-width: 0;
}

.field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field-label {
  font-size: 14px;
  font-weight: 600;
  color: #24303c;
}

.required {
  color: #d14343;
}

.control {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 9px 11px;
  border: 1px solid #d4dbe4;
  border-radius: 6px;
  background: #fff;
  color: #1d2733;
  font: inherit;
  line-height: 1.5;
}

.control:focus {
  border-color: #1f3d5a;
  outline: 2px solid rgba(31, 61, 90, 0.16);
  outline-offset: 1px;
}

.control.is-invalid {
  border-color: #d14343;
}

textarea.control {
  min-height: 104px;
  resize: vertical;
}

.field-error {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: #c0392b;
}

.image-row {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  flex-wrap: wrap;
  min-width: 0;
}

.image-preview {
  display: grid;
  place-items: center;
  width: 112px;
  height: 112px;
  flex: none;
  overflow: hidden;
  border: 1px dashed #cfd7e1;
  border-radius: 8px;
  background: #f7f9fb;
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-placeholder {
  padding: 0 8px;
  font-size: 12px;
  line-height: 1.5;
  text-align: center;
  color: #8695a6;
}

.image-actions {
  display: grid;
  gap: 8px;
  flex: 1 1 240px;
  min-width: 0;
}

.image-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.hint {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
}

.file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.publish-form label.button {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.feedback {
  margin: 0;
  padding: 9px 12px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.5;
}

.feedback-error {
  color: #a02730;
  background: #fdecec;
  border: 1px solid #f3c7c7;
}

.feedback-warning {
  color: #8a5a00;
  background: #fff7e6;
  border: 1px solid #f0d9a8;
}

.feedback-success {
  color: #1c6b3f;
  background: #eaf7ef;
  border: 1px solid #bfe3cd;
}

.pending {
  display: grid;
  gap: 10px;
}

.form-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.empty-title {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 600;
  color: #1f3d5a;
}

@media (max-width: 640px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }

  .publish-title {
    font-size: 19px;
  }

  .image-row {
    gap: 10px;
  }

  .form-actions .button {
    flex: 1 1 auto;
  }
}
</style>
