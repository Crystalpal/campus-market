<script setup>
import { RouterLink } from 'vue-router'
</script>
<template>
  <section class="panel empty-state">
    <p class="eyebrow">404</p>
    <h1>这个页面暂时找不到</h1>
    <p>请检查地址，或回到商品广场继续逛逛。</p>
    <RouterLink class="button button-primary" to="/">返回商品广场</RouterLink>
  </section>
</template>
