<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <section class="panel empty-state not-found">
    <p class="eyebrow">404</p>
    <h1>这个页面暂时找不到</h1>
    <p>可能是链接输错了，或者商品已被移除。你可以回到广场继续淘校园好物。</p>
    <div class="nf-actions">
      <RouterLink class="button button-primary" to="/">返回商品广场</RouterLink>
      <RouterLink class="button" to="/messages">查看咨询消息</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.not-found {
  max-width: 560px;
  margin: 36px auto;
}

.nf-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 6px;
}
</style>
