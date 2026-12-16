<script setup>
import { RouterLink, RouterView, useRoute } from 'vue-router'
import AppIcon from './components/AppIcon.vue'
import { useFavoritesStore } from './stores/favorites.js'
import { useMessagesStore } from './stores/messages.js'
import { useProductStore } from './stores/product.js'

const route = useRoute()
const favorites = useFavoritesStore()
const messages = useMessagesStore()
const store = useProductStore()
</script>

<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink class="brand" to="/" aria-label="校园集市首页">
        <span class="brand-mark" aria-hidden="true">集</span>
        <span class="brand-copy">
          <strong>校园集市</strong>
          <small>校内闲置 · 当面好物</small>
        </span>
      </RouterLink>

      <nav class="main-nav" aria-label="主导航">
        <RouterLink class="nav-link" to="/" :class="{ 'is-active': route.name === 'home' }">
          商品广场
        </RouterLink>
        <RouterLink
          class="nav-link"
          to="/messages"
          :class="{ 'is-active': route.name === 'messages' }"
        >
          消息
          <span v-if="messages.totalUnread > 0" class="nav-badge" aria-label="未读消息数">
            {{ messages.totalUnread }}
          </span>
        </RouterLink>
        <RouterLink
          class="nav-link"
          to="/favorites"
          :class="{ 'is-active': route.name === 'favorites' }"
        >
          我的收藏
        </RouterLink>
        <RouterLink
          class="nav-link"
          to="/mine"
          :class="{ 'is-active': route.name === 'my-products' }"
        >
          我的发布
        </RouterLink>
      </nav>

      <div class="header-actions">
        <RouterLink class="button button-primary header-publish" to="/publish">
          <AppIcon name="plus" :size="15" />
          发布闲置
        </RouterLink>
        <span class="demo-user" title="当前前端演示身份（无真实账号鉴权）">
          <span class="demo-avatar" aria-hidden="true">{{ store.currentUserProfile.name[0] }}</span>
          <span class="demo-user-full">{{ store.currentUserProfile.name }} · 演示</span>
          <span class="demo-user-short">{{ store.currentUserProfile.name }}</span>
        </span>
      </div>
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
      <p>{{ favorites.error }}</p>
      <button class="button button-small" type="button" @click="favorites.save()">重试收藏</button>
    </div>
    <div v-if="messages.error" class="notice" role="alert">
      <p>{{ messages.error }}</p>
      <button class="button button-small" type="button" @click="messages.save()">重试消息</button>
    </div>
    <RouterView />
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <p><strong>校园集市</strong> · 面向大学生的校内闲置流通与当面交易原型</p>
      <p>纯前端课程演示 · 本地浏览存储 · 虚构卖家资料与模拟回复不用于真实交易</p>
    </div>
  </footer>

  <nav class="mobile-tabbar" aria-label="移动端主导航">
    <RouterLink class="tab-item" to="/" :class="{ 'is-active': route.name === 'home' }">
      <AppIcon name="store" :size="20" />
      <span>广场</span>
    </RouterLink>
    <RouterLink class="tab-item" to="/messages" :class="{ 'is-active': route.name === 'messages' }">
      <AppIcon name="message" :size="20" />
      <span>消息</span>
      <span v-if="messages.totalUnread > 0" class="tab-badge">{{ messages.totalUnread }}</span>
    </RouterLink>
    <RouterLink class="tab-item tab-item-publish" to="/publish" aria-label="发布闲置商品">
      <span class="tab-publish-pill">
        <AppIcon name="plus" :size="16" />
        发布
      </span>
    </RouterLink>
    <RouterLink
      class="tab-item"
      to="/favorites"
      :class="{ 'is-active': route.name === 'favorites' }"
    >
      <AppIcon name="heart" :size="20" />
      <span>收藏</span>
    </RouterLink>
    <RouterLink class="tab-item" to="/mine" :class="{ 'is-active': route.name === 'my-products' }">
      <AppIcon name="user" :size="20" />
      <span>我的</span>
    </RouterLink>
  </nav>
</template>
