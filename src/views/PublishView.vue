<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProductImageInput from '@/components/ProductImageInput.vue'
import { useProductStore } from '@/stores/product.js'
import {
  CAMPUS_ZONES,
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  inferCampusZone,
} from '@/utils/product.js'

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/
const QUICK_SPOTS = ['图书馆门口', '第一食堂门口', '教学楼大厅', '南门停车区', '体育馆门口']

const route = useRoute()
const router = useRouter()
const store = useProductStore()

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

const editingId = computed(() => {
  const query = route.query.edit
  const value = Array.isArray(query) ? query[0] : query
  return typeof value === 'string' ? value.trim() : ''
})

const isEditMode = computed(() => editingId.value !== '')
const editingProduct = computed(() =>
  isEditMode.value ? store.getProductById(editingId.value) : undefined,
)

const unavailableReason = computed(() => {
  if (!isEditMode.value) return ''
  if (!editingProduct.value) return 'missing'
  if (editingProduct.value.ownerId !== store.currentUserId) return 'forbidden'
  return ''
})

function emptyForm() {
  return {
    title: '',
    price: '',
    originalPrice: '',
    category: defaultCategory,
    condition: defaultCondition,
    description: '',
    usageDetail: '',
    sellReason: '',
    image: '',
    images: [],
    contact: '',
    pickupLocation: '',
    campusZone: CAMPUS_ZONES[0],
    negotiable: true,
  }
}

const imageProcessing = ref(false)
const form = reactive(emptyForm())
const fieldErrors = reactive({})
const originalCategory = ref('')
const originalCondition = ref('')

const message = ref('')
const messageLevel = ref('error')
const submitting = ref(false)
const retrying = ref(false)
const pendingSave = ref(null)
const hasPendingSave = computed(() => Boolean(pendingSave.value))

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
  return isEditMode.value ? '保存修改' : '立即发布'
})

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

function fillForm(product) {
  form.title = product.title ?? ''
  form.price = product.price === 0 || product.price ? String(product.price) : ''
  form.originalPrice =
    product.originalPrice != null && product.originalPrice !== ''
      ? String(product.originalPrice)
      : ''
  form.category = product.category ?? defaultCategory
  form.condition = product.condition ?? defaultCondition
  form.description = product.description ?? ''
  form.usageDetail = product.usageDetail ?? ''
  form.sellReason = product.sellReason ?? ''
  form.image = product.image ?? ''
  form.images = Array.isArray(product.images)
    ? [...product.images]
    : product.image
      ? [product.image]
      : []
  form.contact = product.contact ?? ''
  form.pickupLocation = product.pickupLocation ?? ''
  form.campusZone = product.campusZone || inferCampusZone(product.pickupLocation)
  form.negotiable = Boolean(product.negotiable)
  originalCategory.value = product.category ?? ''
  originalCondition.value = product.condition ?? ''
}

function loadFromRoute() {
  clearFeedback()
  clearAllFieldErrors()
  imageProcessing.value = false
  originalCategory.value = ''
  originalCondition.value = ''
  pendingSave.value = null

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

function applySpot(spot) {
  form.pickupLocation = spot
  form.campusZone = inferCampusZone(spot)
  clearFieldError('pickupLocation')
}

function validate() {
  clearAllFieldErrors()

  if (!form.title.trim()) fieldErrors.title = '请填写商品标题'

  const priceText = String(form.price ?? '').trim()
  if (!priceText) {
    fieldErrors.price = '请填写商品价格，免费商品请填 0'
  } else if (!PRICE_PATTERN.test(priceText)) {
    fieldErrors.price = '价格需为不小于 0 的数字，最多两位小数'
  } else if (!Number.isFinite(Number(priceText)) || Number(priceText) < 0) {
    fieldErrors.price = '价格需为不小于 0 的数字'
  }

  const origText = String(form.originalPrice ?? '').trim()
  if (origText && (!PRICE_PATTERN.test(origText) || Number(origText) < 0)) {
    fieldErrors.originalPrice = '原价需为不小于 0 的数字，可留空'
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

  const valid = Object.keys(fieldErrors).length === 0
  if (!valid) nextTick(() => document.querySelector('.publish-form [aria-invalid=true]')?.focus())
  return valid
}

function buildPayload() {
  const orig = String(form.originalPrice ?? '').trim()
  return {
    title: String(form.title ?? '').trim(),
    price: String(form.price ?? '').trim(),
    originalPrice: orig === '' ? null : Number(orig),
    category: form.category,
    condition: form.condition,
    description: String(form.description ?? '').trim(),
    usageDetail: String(form.usageDetail ?? '').trim(),
    sellReason: String(form.sellReason ?? '').trim(),
    image: form.image,
    images: form.images.length ? [...form.images] : form.image ? [form.image] : [],
    contact: String(form.contact ?? '').trim(),
    pickupLocation: String(form.pickupLocation ?? '').trim(),
    campusZone: form.campusZone || inferCampusZone(form.pickupLocation),
    negotiable: Boolean(form.negotiable),
  }
}

async function handleSubmit() {
  if (submitting.value || hasPendingSave.value) return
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
      <p class="eyebrow">{{ isEditMode ? '更新闲置信息' : '校内发布' }}</p>
      <h1 class="publish-title">{{ isEditMode ? '编辑商品信息' : '发布一件闲置好物' }}</h1>
      <p class="muted">
        {{
          isEditMode
            ? '保存后商品广场、详情页、收藏夹与我的发布将立即同步更新。'
            : '填清成色、售价与校内自提地点，让同校同学更放心联系你。'
        }}
      </p>
    </header>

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
      <div class="form-col-main">
        <div class="field">
          <label class="field-label" for="product-title">
            商品标题 <span class="required">*</span>
          </label>
          <input
            id="product-title"
            v-model="form.title"
            required
            :aria-invalid="Boolean(fieldErrors.title)"
            :aria-describedby="fieldErrors.title ? 'error-title' : undefined"
            class="control"
            :class="{ 'is-invalid': fieldErrors.title }"
            type="text"
            autocomplete="off"
            placeholder="例如：数据结构（C 语言版）第 3 版，附笔记"
            @input="clearFieldError('title')"
          />
          <p v-if="fieldErrors.title" id="error-title" class="field-error">
            {{ fieldErrors.title }}
          </p>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="product-price">
              转让价（元） <span class="required">*</span>
            </label>
            <input
              id="product-price"
              v-model="form.price"
              required
              :aria-invalid="Boolean(fieldErrors.price)"
              :aria-describedby="fieldErrors.price ? 'error-price' : undefined"
              class="control"
              :class="{ 'is-invalid': fieldErrors.price }"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder="例如：25，免费送填 0"
              @input="clearFieldError('price')"
            />
            <p v-if="fieldErrors.price" id="error-price" class="field-error">
              {{ fieldErrors.price }}
            </p>
          </div>

          <div class="field">
            <label class="field-label" for="product-original-price">入手原价（选填）</label>
            <input
              id="product-original-price"
              v-model="form.originalPrice"
              :aria-invalid="Boolean(fieldErrors.originalPrice)"
              :aria-describedby="fieldErrors.originalPrice ? 'error-originalPrice' : undefined"
              class="control"
              :class="{ 'is-invalid': fieldErrors.originalPrice }"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder="例如：68，方便同学对比"
              @input="clearFieldError('originalPrice')"
            />
            <p v-if="fieldErrors.originalPrice" id="error-originalPrice" class="field-error">
              {{ fieldErrors.originalPrice }}
            </p>
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="product-category">
              商品分类 <span class="required">*</span>
            </label>
            <select
              id="product-category"
              v-model="form.category"
              required
              :aria-invalid="Boolean(fieldErrors.category)"
              :aria-describedby="fieldErrors.category ? 'error-category' : undefined"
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
            <p v-if="fieldErrors.category" id="error-category" class="field-error">
              {{ fieldErrors.category }}
            </p>
          </div>

          <div class="field">
            <label class="field-label" for="product-condition">
              商品成色 <span class="required">*</span>
            </label>
            <select
              id="product-condition"
              v-model="form.condition"
              required
              :aria-invalid="Boolean(fieldErrors.condition)"
              :aria-describedby="fieldErrors.condition ? 'error-condition' : undefined"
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
            <p v-if="fieldErrors.condition" id="error-condition" class="field-error">
              {{ fieldErrors.condition }}
            </p>
          </div>
        </div>

        <label class="negotiable-row">
          <input v-model="form.negotiable" type="checkbox" />
          <span>接受同校小刀议价（将在卡片与详情页标注「可小刀」）</span>
        </label>

        <div class="field">
          <label class="field-label" for="product-description">
            商品描述 <span class="required">*</span>
          </label>
          <textarea
            id="product-description"
            v-model="form.description"
            required
            :aria-invalid="Boolean(fieldErrors.description)"
            :aria-describedby="fieldErrors.description ? 'error-description' : undefined"
            class="control"
            :class="{ 'is-invalid': fieldErrors.description }"
            rows="4"
            placeholder="写清版次型号、功能是否完好、配件是否齐全、有无划痕或笔记等"
            @input="clearFieldError('description')"
          ></textarea>
          <p v-if="fieldErrors.description" id="error-description" class="field-error">
            {{ fieldErrors.description }}
          </p>
        </div>

        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="product-usage">使用情况简述（选填）</label>
            <input
              id="product-usage"
              v-model="form.usageDetail"
              class="control"
              type="text"
              placeholder="例如：用了一学期，干净无破损"
            />
          </div>
          <div class="field">
            <label class="field-label" for="product-reason">出售原因（选填）</label>
            <input
              id="product-reason"
              v-model="form.sellReason"
              class="control"
              type="text"
              placeholder="例如：课程结课 / 毕业带不走"
            />
          </div>
        </div>
      </div>

      <div class="form-col-side">
        <ProductImageInput
          :key="editingId"
          v-model="form.image"
          v-model:images="form.images"
          v-model:processing="imageProcessing"
        />

        <div class="trade-box">
          <h2 class="sub-heading">校内面交信息</h2>

          <div class="field">
            <label class="field-label" for="product-zone">所在片区</label>
            <select id="product-zone" v-model="form.campusZone" class="control">
              <option v-for="z in CAMPUS_ZONES" :key="z" :value="z">{{ z }}</option>
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="product-location">
              具体交易地点 <span class="required">*</span>
            </label>
            <input
              id="product-location"
              v-model="form.pickupLocation"
              required
              :aria-invalid="Boolean(fieldErrors.pickupLocation)"
              :aria-describedby="fieldErrors.pickupLocation ? 'error-pickupLocation' : undefined"
              class="control"
              :class="{ 'is-invalid': fieldErrors.pickupLocation }"
              type="text"
              autocomplete="off"
              placeholder="例如：图书馆东门 / 第一食堂门口"
              @input="clearFieldError('pickupLocation')"
            />
            <div class="spot-chips">
              <button
                v-for="spot in QUICK_SPOTS"
                :key="spot"
                type="button"
                class="spot-chip"
                @click="applySpot(spot)"
              >
                {{ spot }}
              </button>
            </div>
            <p v-if="fieldErrors.pickupLocation" id="error-pickupLocation" class="field-error">
              {{ fieldErrors.pickupLocation }}
            </p>
          </div>

          <div class="field">
            <label class="field-label" for="product-contact">
              演示联系方式 <span class="required">*</span>
            </label>
            <input
              id="product-contact"
              v-model="form.contact"
              required
              :aria-invalid="Boolean(fieldErrors.contact)"
              :aria-describedby="fieldErrors.contact ? 'error-contact' : undefined"
              class="control"
              :class="{ 'is-invalid': fieldErrors.contact }"
              type="text"
              autocomplete="off"
              placeholder="请填写虚构演示联系方式，如 demo_wx_001"
              @input="clearFieldError('contact')"
            />
            <p v-if="fieldErrors.contact" id="error-contact" class="field-error">
              {{ fieldErrors.contact }}
            </p>
          </div>
        </div>
      </div>

      <p
        v-if="message && !hasPendingSave"
        class="feedback form-full"
        :class="'feedback-' + messageLevel"
        role="status"
      >
        {{ message }}
      </p>

      <div v-if="hasPendingSave" class="pending form-full">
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

      <div v-else class="form-actions form-full">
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
  gap: 16px;
  width: 100%;
  min-width: 0;
}

.publish-head {
  display: grid;
  gap: 4px;
}

.publish-head p:last-child {
  margin: 0;
}

.publish-title {
  margin: 0;
}

.publish-form {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  gap: 24px 32px;
  align-items: start;
  min-width: 0;
}

.form-col-main,
.form-col-side {
  display: grid;
  gap: 16px;
  min-width: 0;
}

.form-full {
  grid-column: 1 / -1;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

.field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.required {
  color: var(--tone-danger);
}

.control {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 42px;
  padding: 9px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--ink-primary);
  font: inherit;
  line-height: 1.45;
}

.control:focus {
  border-color: var(--color-primary);
  outline: 2px solid rgba(201, 70, 36, 0.14);
  outline-offset: 1px;
}

.control.is-invalid {
  border-color: var(--tone-danger);
}

textarea.control {
  min-height: 104px;
  resize: vertical;
}

.negotiable-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  font-size: 0.875rem;
  color: var(--ink-primary);
  cursor: pointer;
}

.negotiable-row input {
  width: 17px;
  height: 17px;
  accent-color: var(--color-primary);
  flex-shrink: 0;
}

.trade-box {
  display: grid;
  gap: 14px;
  padding: 16px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
}

.sub-heading {
  margin: 0;
  font-size: 0.96rem;
}

.spot-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.spot-chip {
  padding: 3px 9px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.76rem;
}

.spot-chip:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.field-error {
  margin: 0;
  font-size: 0.8rem;
  color: var(--tone-danger);
}

.feedback {
  margin: 0;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
}

.feedback-error {
  color: var(--tone-danger);
  background: var(--tone-danger-soft);
  border: 1px solid #f0c2c6;
}

.feedback-warning {
  color: var(--tone-ochre);
  background: var(--tone-ochre-soft);
  border: 1px solid #ecd6b2;
}

.feedback-success {
  color: var(--tone-pine);
  background: var(--tone-pine-soft);
  border: 1px solid #c2dfd4;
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
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
}

.empty-title {
  margin: 0 0 4px;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ink-primary);
}

@media (max-width: 900px) {
  .publish-form {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
}

@media (max-width: 600px) {
  .grid-2 {
    grid-template-columns: minmax(0, 1fr);
  }

  .form-actions .button {
    flex: 1 1 auto;
  }
}
</style>
