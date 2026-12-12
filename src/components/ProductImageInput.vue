<script setup>
import { ref, onBeforeUnmount, watch } from 'vue'
import { DEFAULT_PRODUCT_IMAGE } from '@/utils/product.js'
const image = defineModel({ type: String, required: true })
const imageProcessing = defineModel('processing', { type: Boolean, required: true })
const broken = ref(false)
watch(image, () => {
  broken.value = false
})
const MAX_IMAGE_SIZE = 500 * 1024 // 500KB，手册建议的页面规则，界面上要注明
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp']
const imageError = ref('')
const imageInput = ref(null)
let imageReadToken = 0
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
    cancelImageTask()
    imageError.value = '图片处理超时，请重新选择'
  }, 10000)

  probe.onload = () => {
    clearTimeout(timer)
    if (!finishImageTask(token)) return
    image.value = dataUrl // 只有 data URL 才能持久化，blob: 地址刷新后会失效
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
  image.value = ''
  imageError.value = ''
  if (imageInput.value) imageInput.value.value = ''
}

// 组件卸载（离开页面）时让所有未完成的图片回调失效
onBeforeUnmount(() => {
  cancelImageTask()
})
</script>
<template>
  <div class="field">
    <span class="field-label">商品图片</span>
    <div class="image-row">
      <div class="image-preview">
        <img
          v-if="image"
          :src="broken ? DEFAULT_PRODUCT_IMAGE : image"
          @error="broken = true"
          alt="商品图片预览"
        />
        <span v-else class="image-placeholder">未选择图片<br />将使用占位图</span>
      </div>
      <div class="image-actions">
        <p v-if="broken" role="status">原图无法显示，可替换或清除图片。</p>
        <input
          id="product-image"
          ref="imageInput"
          class="file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          @change="onImageChange"
        />
        <div class="image-buttons">
          <label class="button" for="product-image">{{ image ? '替换图片' : '选择图片' }}</label>
          <button v-if="image || imageProcessing" class="button" type="button" @click="clearImage">
            清除图片
          </button>
        </div>
        <p v-if="imageProcessing" class="muted hint" role="status">图片读取/解码中，请稍候…</p>
        <p class="muted hint">
          支持 JPEG、PNG、WebP，单张原文件不超过 500KB；超出请先压缩。图片会转成 data URL
          保存在浏览器本地，刷新后仍可用。
        </p>
        <p role="alert" v-if="imageError" class="field-error">{{ imageError }}</p>
      </div>
    </div>
  </div>
</template>
<style scoped>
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
  color: #526860;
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

label.button {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.file-input:focus-visible + .image-buttons label {
  outline: 3px solid #995500;
  outline-offset: 4px;
}
.field {
  display: grid;
  gap: 8px;
  font-weight: 600;
  min-width: 0;
}
.image-row {
  background: #f4f9f6;
  padding: 16px;
  border: 1px dashed #82a99a;
  border-radius: 14px;
  font-weight: 400;
}
.image-preview {
  background: white;
}
.field-error {
  color: #a02730;
}
</style>
