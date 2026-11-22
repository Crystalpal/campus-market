<script setup>
import { RouterLink } from 'vue-router'
import { useProductStore } from '../stores/product.js'
const store = useProductStore()
</script>
<template>
  <section class="panel placeholder">
    <p class="eyebrow">CAMPUS MARKET</p>
    <h1>商品广场</h1>
    <p class="muted">商品列表即将上线，先去管理你发布的闲置吧。</p>
    <p>当前商品数：{{ store.products.length }}</p>
    <p>第一件商品：{{ store.products[0]?.title || '暂无商品' }}</p>
    <RouterLink class="button button-primary" to="/mine">查看我的发布</RouterLink>
  </section>
</template>
