<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, required: true },
})

const isSold = computed(() => props.status === 'sold')
</script>

<template>
  <span class="badge" :class="{ 'badge-sold': isSold }">
    {{ isSold ? '已售' : '在售' }}
  </span>
</template>
