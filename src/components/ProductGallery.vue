<script setup>
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { DEFAULT_PRODUCT_IMAGE, handleProductImageError } from '@/utils/product.js'

const props = defineProps({
  images: { type: Array, default: () => [] },
  primaryImage: { type: String, default: '' },
  title: { type: String, required: true },
})

const photoList = computed(() => {
  const list = Array.isArray(props.images)
    ? props.images.filter((src) => typeof src === 'string' && src.trim())
    : []
  if (list.length) return list
  return [props.primaryImage || DEFAULT_PRODUCT_IMAGE]
})

const activeIndex = ref(0)

watch(
  () => [props.primaryImage, props.images?.length],
  () => {
    activeIndex.value = 0
  },
)

const activeSrc = computed(() => photoList.value[activeIndex.value] || DEFAULT_PRODUCT_IMAGE)

function step(delta) {
  const len = photoList.value.length
  if (len <= 1) return
  activeIndex.value = (activeIndex.value + delta + len) % len
}
</script>

<template>
  <div class="gallery">
    <div class="gallery-stage">
      <img
        :key="activeSrc"
        class="product-image"
        :src="activeSrc"
        :alt="`${title}（第 ${activeIndex + 1} 张实拍图）`"
        @error="handleProductImageError"
      />
      <template v-if="photoList.length > 1">
        <button
          type="button"
          class="nav-arrow arrow-prev"
          aria-label="查看上一张商品图"
          @click="step(-1)"
        >
          <AppIcon name="arrow-left" :size="18" />
        </button>
        <button
          type="button"
          class="nav-arrow arrow-next"
          aria-label="查看下一张商品图"
          @click="step(1)"
        >
          <AppIcon name="arrow-right" :size="18" />
        </button>
        <span class="gallery-counter" aria-live="polite">
          {{ activeIndex + 1 }} / {{ photoList.length }}
        </span>
      </template>
    </div>

    <div
      v-if="photoList.length > 1"
      class="gallery-thumbs"
      role="list"
      aria-label="商品多角度缩略图"
    >
      <button
        v-for="(src, index) in photoList"
        :key="src + '-' + index"
        type="button"
        class="thumb-btn"
        :class="{ active: index === activeIndex }"
        :aria-label="`切换到第 ${index + 1} 张图`"
        :aria-pressed="index === activeIndex"
        @click="activeIndex = index"
      >
        <img :src="src" :alt="`${title} 缩略图 ${index + 1}`" @error="handleProductImageError" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.gallery {
  display: grid;
  gap: 10px;
}

.gallery-stage {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: #ece7dd;
  aspect-ratio: 4 / 3;
}

.product-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.nav-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(29, 27, 24, 0.52);
  color: #fff;
  display: grid;
  place-items: center;
  backdrop-filter: blur(4px);
}

.nav-arrow:hover {
  background: rgba(29, 27, 24, 0.78);
}

.arrow-prev {
  left: 12px;
}

.arrow-next {
  right: 12px;
}

.gallery-counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: rgba(29, 27, 24, 0.68);
  color: #fff;
  font-size: 0.76rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.gallery-thumbs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}

.thumb-btn {
  padding: 0;
  width: 78px;
  height: 58px;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 2px solid transparent;
  background: #ece7dd;
  opacity: 0.72;
  transition:
    opacity 0.15s ease,
    border-color 0.15s ease;
}

.thumb-btn:hover {
  opacity: 1;
}

.thumb-btn.active {
  border-color: var(--color-primary);
  opacity: 1;
}

.thumb-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
