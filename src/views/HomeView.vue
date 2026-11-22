 <script setup>
import { useProductStore } from '../stores/product.js'

const store = useProductStore()
</script>

<template>
  <h1>商品广场</h1>
  <p>当前商品数：{{ store.products.length }}</p>
  <p>第一件商品：{{ store.products[0]?.title }}</p>
</template> 