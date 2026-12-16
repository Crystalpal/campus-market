<script setup>
import { computed, onMounted, ref } from 'vue'

const cancel = ref(null)
onMounted(() => cancel.value?.focus())

const props = defineProps({
  action: { type: String, default: '' }, // 'sold' | 'relist' | 'reserve' | 'cancel-reserve'
  relist: Boolean,
  title: { type: String, required: true },
})

defineEmits(['confirm', 'cancel'])

const resolvedAction = computed(() => {
  if (props.action) return props.action
  return props.relist ? 'relist' : 'sold'
})

const copy = computed(() => {
  switch (resolvedAction.value) {
    case 'relist':
      return { prompt: '确认重新上架', button: '确认上架' }
    case 'reserve':
      return { prompt: '确认标记为已预留（约面交中）', button: '确认预留' }
    case 'cancel-reserve':
      return { prompt: '确认取消预留并恢复在售', button: '恢复在售' }
    default:
      return { prompt: '确认标记已售', button: '确认已售' }
  }
})
</script>

<template>
  <div class="sold-confirmation" role="region" aria-label="状态变更确认">
    <p>{{ copy.prompt }}“{{ title }}”？</p>
    <div class="confirm-buttons">
      <button type="button" class="button button-small button-primary" @click="$emit('confirm')">
        {{ copy.button }}
      </button>
      <button ref="cancel" type="button" class="button button-small" @click="$emit('cancel')">
        取消
      </button>
    </div>
  </div>
</template>

<style scoped>
.sold-confirmation {
  grid-column: 1 / -1;
  background: var(--bg-warm-tint);
  border: 1px solid #ead8c7;
  border-radius: var(--radius-md);
  padding: 14px 16px;
}

.sold-confirmation p {
  margin-bottom: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink-primary);
  overflow-wrap: anywhere;
}

.confirm-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
