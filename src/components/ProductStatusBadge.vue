<script setup>
import { computed } from 'vue'
import { STATUS_LABELS } from '@/utils/product.js'

const props = defineProps({
  status: { type: String, required: true },
})

const label = computed(() => STATUS_LABELS[props.status] || '在售')
const badgeClass = computed(() => ({
  'badge-sold': props.status === 'sold',
  'badge-reserved': props.status === 'reserved',
}))
</script>

<template>
  <span class="badge" :class="badgeClass">
    {{ label }}
  </span>
</template>
