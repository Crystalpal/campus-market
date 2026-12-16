import { FAVORITES_KEY, useFavoritesStore } from '../stores/favorites.js'
import { HISTORY_KEY, useHistoryStore } from '../stores/history.js'
import { buildSeedThreads, MESSAGES_KEY, useMessagesStore } from '../stores/messages.js'
import {
  createDemoProducts,
  CURRENT_DATA_VERSION,
  DATA_VERSION_KEY,
  STORAGE_KEY,
  useProductStore,
} from '../stores/product.js'
import { writeStorageEntries } from './storage.js'

export function resetAllDemoData() {
  const products = useProductStore()
  const favorites = useFavoritesStore()
  const messages = useMessagesStore()
  const history = useHistoryStore()
  const threads = buildSeedThreads()
  try {
    writeStorageEntries([
      [STORAGE_KEY, JSON.stringify(createDemoProducts())],
      [DATA_VERSION_KEY, CURRENT_DATA_VERSION],
      [FAVORITES_KEY, '[]'],
      [MESSAGES_KEY, JSON.stringify(threads)],
      [HISTORY_KEY, JSON.stringify({ viewedIds: [], searches: [] })],
    ])
  } catch {
    return false
  }
  products.resetDemoData({ alreadySaved: true })
  favorites.ids = []
  favorites.error = ''
  messages.threads = threads
  messages.error = ''
  history.viewedIds = []
  history.searches = []
  return true
}
