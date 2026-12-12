<script setup>
import { ref, onMounted } from 'vue'
const cancel = ref(null)
onMounted(() => cancel.value.focus())
defineProps({ relist: Boolean, title: { type: String, required: true } })

defineEmits(['confirm', 'cancel'])
</script>

<template>
  <div class="sold-confirmation">
    <p>{{ relist ? '确认重新上架' : '确认标记已售' }}“{{ title }}”？</p>
    <div>
      <button type="button" class="button button-small button-primary" @click="$emit('confirm')">
        {{ relist ? '确认上架' : '确认已售' }}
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
  background: #f1f6f3;
  border-radius: 8px;
  padding: 16px;
}
.sold-confirmation p {
  margin-bottom: 12px;
  overflow-wrap: anywhere;
}
.sold-confirmation > div {
  display: flex;
  gap: 12px;
}
</style>
