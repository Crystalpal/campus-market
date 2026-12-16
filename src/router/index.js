import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ProductDetailView from '../views/ProductDetailView.vue'
import PublishView from '../views/PublishView.vue'
import MyProductsView from '../views/MyProductsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, savedPosition) => {
    if (savedPosition) return savedPosition
    if (to.path === from.path) return false
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '商品广场' } },
    {
      path: '/items/:id',
      name: 'product-detail',
      component: ProductDetailView,
      meta: { title: '商品详情' },
    },
    { path: '/publish', name: 'publish', component: PublishView, meta: { title: '发布商品' } },
    {
      path: '/messages',
      name: 'messages',
      component: () => import('../views/MessagesView.vue'),
      meta: { title: '咨询消息' },
    },
    {
      path: '/favorites',
      name: 'favorites',
      component: () => import('../views/FavoritesView.vue'),
      meta: { title: '我的收藏' },
    },
    { path: '/mine', name: 'my-products', component: MyProductsView, meta: { title: '我的发布' } },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
      meta: { title: '页面未找到' },
    },
  ],
})

router.afterEach((to) => {
  document.title = `${to.meta.title || '校园集市'} · 校园集市`
})

export default router
