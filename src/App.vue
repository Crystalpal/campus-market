<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { useProductStore } from './stores/product.js'
import { useFavoritesStore } from './stores/favorites.js'

const favorites = useFavoritesStore()
const store = useProductStore()
</script>

<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink class="brand" to="/" aria-label="校园集市首页">
        <span class="brand-mark" aria-hidden="true">集</span>
        <span><strong>校园集市</strong><small>让闲置，遇见下一位主人</small></span>
      </RouterLink>
      <nav class="main-nav" aria-label="主导航">
        <RouterLink class="nav-link" to="/">商品广场</RouterLink>
        <RouterLink class="nav-link" to="/publish">发布商品</RouterLink>
        <RouterLink class="nav-link" to="/mine">我的发布</RouterLink>
        <RouterLink class="nav-link" to="/favorites">我的收藏</RouterLink>
      </nav>
      <span class="demo-user">演示用户</span>
    </div>
  </header>
  <main id="main-content" class="container page-main" tabindex="-1">
    <div v-if="store.persistenceError" class="notice" role="alert">
      <p>{{ store.persistenceError }}</p>
      <button class="button button-small" type="button" @click="store.saveProducts()">
        重试保存
      </button>
    </div>
    <div v-if="favorites.error" class="notice" role="alert">
      {{ favorites.error }} <button class="button" @click="favorites.save">重试收藏</button>
    </div>
    <RouterView />
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <p>校园集市 · 让好物继续发光</p>
      <p>课程演示 · 数据保存在当前浏览器 · 示例联系方式不可用于交易</p>
    </div>
  </footer>
</template>
