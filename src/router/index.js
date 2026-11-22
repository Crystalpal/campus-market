 import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ProductDetailView from '../views/ProductDetailView.vue'
import PublishView from '../views/PublishView.vue'
import MyProductsView from '../views/MyProductsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/items/:id',
      name: 'product-detail',
      component: ProductDetailView,
    },
    { path: '/publish', name: 'publish', component: PublishView },
    { path: '/mine', name: 'my-products', component: MyProductsView },
  ],
})

export default router