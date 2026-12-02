<script setup>
defineProps({
  title: { type: String, required: true },
})

defineEmits(['confirm', 'cancel'])
</script>

<template>
  <div class="sold-confirmation">
    <p>确认“{{ title }}”已售出？确认后将显示为已售。</p>
    <div>
      <button type="button" class="button button-small button-primary" @click="$emit('confirm')">
        确认已售
      </button>
      <button type="button" class="button button-small" @click="$emit('cancel')">取消</button>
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
