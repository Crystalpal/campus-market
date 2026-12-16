<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { DEFAULT_PRODUCT_IMAGE } from '@/utils/product.js'

const image = defineModel({ type: String, required: true })
const images = defineModel('images', { type: Array, default: () => [] })
const imageProcessing = defineModel('processing', { type: Boolean, required: true })

const broken = ref(false)
watch(image, () => {
  broken.value = false
})

const MAX_PHOTOS = 4
const MAX_IMAGE_SIZE = 500 * 1024 // 500KB 单张原文件限制
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const imageError = ref('')
const imageInput = ref(null)
const extraInput = ref(null)
let imageReadToken = 0

const galleryList = computed(() => {
  const list = Array.isArray(images.value) ? images.value.filter(Boolean) : []
  if (image.value && !list.includes(image.value)) return [image.value, ...list].slice(0, MAX_PHOTOS)
  return list.slice(0, MAX_PHOTOS)
})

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

function beginImageTask() {
  imageReadToken += 1
  imageProcessing.value = true
  return imageReadToken
}

function finishImageTask(token) {
  if (token !== imageReadToken) return false
  imageProcessing.value = false
  return true
}

function cancelImageTask() {
  imageReadToken += 1
  imageProcessing.value = false
}

function readBatchFile(file) {
  return new Promise((resolve, reject) => {
    if (
      file.type
        ? !ACCEPTED_TYPES.includes(file.type)
        : !ACCEPTED_EXTENSIONS.includes(fileExtension(file.name))
    ) {
      reject(new Error('仅支持 JPEG、PNG、WebP 格式的图片'))
      return
    }
    if (file.size > MAX_IMAGE_SIZE) {
      reject(new Error('图片超过单张 500KB 限制，请压缩后重新选择'))
      return
    }
    const timer = setTimeout(() => reject(new Error('图片处理超时，请重新选择')), 10000)
    const fail = () => {
      clearTimeout(timer)
      reject(new Error('图片无法读取或解码，请重新选择'))
    }
    const reader = new FileReader()
    reader.onerror = fail
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:')) return fail()
      const result = reader.result
      const probe = new Image()
      probe.onerror = fail
      probe.onload = () => {
        clearTimeout(timer)
        resolve(result)
      }
      probe.src = result
    }
    reader.readAsDataURL(file)
  })
}

async function readBatch(files, mode) {
  const token = beginImageTask()
  imageError.value = ''
  try {
    const existing = mode === 'append' ? galleryList.value : []
    if (existing.length + files.length > MAX_PHOTOS)
      throw new Error(`最多上传 ${MAX_PHOTOS} 张实拍图`)
    const next = [...existing]
    for (const file of files) {
      const src = await readBatchFile(file)
      if (token !== imageReadToken) return
      if (!next.includes(src)) next.push(src)
    }
    if (!finishImageTask(token)) return
    image.value = next[0] || ''
    images.value = next
  } catch (error) {
    if (finishImageTask(token)) imageError.value = error.message
  }
}

function readAndVerifyFile(file, mode) {
  imageError.value = ''
  const token = beginImageTask()

  if (!file) {
    finishImageTask(token)
    return
  }

  const typeOk = ACCEPTED_TYPES.includes(file.type)
  const extOk = ACCEPTED_EXTENSIONS.includes(fileExtension(file.name))
  if (file.type ? !typeOk : !extOk) {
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
    if (token !== imageReadToken) return
    const result = reader.result
    if (typeof result !== 'string' || !result.startsWith('data:')) {
      if (finishImageTask(token)) imageError.value = '图片读取失败，请重新选择'
      return
    }
    verifyImage(result, token, mode)
  }
  reader.onerror = () => {
    if (finishImageTask(token)) imageError.value = '图片读取失败，请重新选择'
  }
  reader.readAsDataURL(file)
}

function onCoverChange(event) {
  const input = event.target
  const files = [...(input.files || [])]
  input.value = ''
  if (files.length > 1) readBatch(files, 'cover')
  else readAndVerifyFile(files[0], 'cover')
}

function onExtraChange(event) {
  const input = event.target
  const files = [...(input.files || [])]
  input.value = ''
  if (galleryList.value.length >= MAX_PHOTOS) {
    imageError.value = `最多上传 ${MAX_PHOTOS} 张实拍图`
    return
  }
  if (files.length > 1) readBatch(files, 'append')
  else readAndVerifyFile(files[0], 'append')
}

function verifyImage(dataUrl, token, mode) {
  const probe = new Image()
  const timer = setTimeout(() => {
    if (token !== imageReadToken) return
    cancelImageTask()
    imageError.value = '图片处理超时，请重新选择'
  }, 10000)

  probe.onload = () => {
    clearTimeout(timer)
    if (!finishImageTask(token)) return
    if (mode === 'append' && image.value) {
      const next = [...galleryList.value.filter((s) => s !== dataUrl), dataUrl].slice(0, MAX_PHOTOS)
      images.value = next
      if (!image.value) image.value = next[0]
    } else {
      const rest = galleryList.value.filter((s) => s !== image.value && s !== dataUrl)
      image.value = dataUrl
      images.value = [dataUrl, ...rest].slice(0, MAX_PHOTOS)
    }
    imageError.value = ''
  }
  probe.onerror = () => {
    clearTimeout(timer)
    if (!finishImageTask(token)) return
    imageError.value = '图片无法解码（文件可能已损坏），请重新选择；已保留原来的图片'
  }
  probe.src = dataUrl
}

function setAsCover(src) {
  cancelImageTask()
  const rest = galleryList.value.filter((s) => s !== src)
  image.value = src
  images.value = [src, ...rest]
}

function removePhoto(index) {
  cancelImageTask()
  const next = galleryList.value.filter((_, i) => i !== index)
  images.value = next
  image.value = next[0] || ''
  imageError.value = ''
}

function clearImage() {
  cancelImageTask()
  image.value = ''
  images.value = []
  imageError.value = ''
  if (imageInput.value) imageInput.value.value = ''
  if (extraInput.value) extraInput.value.value = ''
}

onBeforeUnmount(() => {
  cancelImageTask()
})
</script>

<template>
  <div class="field">
    <span class="field-label">商品实拍图（最多 {{ MAX_PHOTOS }} 张）</span>
    <div class="image-row">
      <div class="image-preview">
        <img
          v-if="image"
          :src="broken ? DEFAULT_PRODUCT_IMAGE : image"
          alt="商品图片预览"
          @error="broken = true"
        />
        <span v-else class="image-placeholder">
          <AppIcon name="camera" :size="24" />
          <span>未选实拍图<br />默认用占位图</span>
        </span>
      </div>

      <div class="image-actions">
        <p v-if="broken" class="hint" role="status">原图无法显示，可替换或清除图片。</p>
        <input
          id="product-image"
          ref="imageInput"
          class="file-input"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          @change="onCoverChange"
        />
        <input
          id="product-image-extra"
          ref="extraInput"
          class="file-input"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          @change="onExtraChange"
        />
        <div class="image-buttons">
          <label class="button button-small" for="product-image">
            {{ image ? '替换封面图' : '选择图片' }}
          </label>
          <label
            v-if="image && galleryList.length < MAX_PHOTOS"
            class="button button-small button-subtle"
            for="product-image-extra"
          >
            + 添加细节图（{{ galleryList.length }}/{{ MAX_PHOTOS }}）
          </label>
          <button
            v-if="image || imageProcessing"
            class="button button-small"
            type="button"
            @click="clearImage"
          >
            清除图片
          </button>
        </div>

        <p v-if="imageProcessing" class="muted hint" role="status">图片读取/解码中，请稍候…</p>
        <p class="muted hint">
          建议在自然光下拍摄实物及细节成色；支持 JPEG、PNG、WebP，单张不超过 500KB，以 data URL
          保存在当前浏览器中。
        </p>
        <p v-if="imageError" role="alert" class="field-error">{{ imageError }}</p>
      </div>

      <div v-if="galleryList.length > 1" class="thumb-strip" aria-label="已选多图列表">
        <div v-for="(src, idx) in galleryList" :key="src + '-' + idx" class="thumb-card">
          <img :src="src" :alt="`实拍图 ${idx + 1}`" />
          <div class="thumb-ops">
            <span v-if="idx === 0" class="cover-tag">封面</span>
            <button v-else type="button" class="mini-op" @click="setAsCover(src)">设封面</button>
            <button
              type="button"
              class="mini-op danger"
              :aria-label="`移除第 ${idx + 1} 张图片`"
              @click="removePhoto(idx)"
            >
              删
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.field-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--ink-primary);
}

.image-row {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  flex-wrap: wrap;
  min-width: 0;
  padding: 16px;
  background: var(--bg-warm-tint);
  border: 1.5px dashed var(--border-strong);
  border-radius: var(--radius-md);
}

.image-preview {
  display: grid;
  place-items: center;
  width: 128px;
  height: 96px;
  flex: none;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-placeholder {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 0 8px;
  font-size: 0.74rem;
  line-height: 1.4;
  text-align: center;
  color: var(--ink-tertiary);
}

.image-actions {
  display: grid;
  gap: 8px;
  flex: 1 1 220px;
  min-width: 0;
}

.image-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.hint {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.5;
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

label.button {
  cursor: pointer;
}

.file-input:focus-visible + .file-input + .image-buttons label:first-child,
.file-input:focus-visible + .image-buttons label:first-child {
  outline: 2.5px solid var(--color-primary);
  outline-offset: 3px;
}

.field-error {
  margin: 0;
  font-size: 0.8rem;
  color: var(--tone-danger);
}

.thumb-strip {
  width: 100%;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 10px;
  border-top: 1px solid #eadfd1;
}

.thumb-card {
  width: 86px;
  display: grid;
  gap: 4px;
}

.thumb-card img {
  width: 86px;
  height: 64px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  border: 1px solid var(--border-subtle);
}

.thumb-ops {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  font-size: 0.72rem;
}

.cover-tag {
  color: var(--color-primary);
  font-weight: 700;
}

.mini-op {
  padding: 2px 5px;
  border: 1px solid var(--border-subtle);
  border-radius: 4px;
  background: var(--bg-surface);
  color: var(--ink-secondary);
  font-size: 0.7rem;
}

.mini-op.danger {
  color: var(--tone-danger);
}
</style>
