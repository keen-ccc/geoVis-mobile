import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { ApiError, fetchPoiCategories, searchPois, type GridBounds, type PoiItem, type PoiSearchPayload } from '@/services/api'
import { useGridSelectorStore } from '@/store/gridSelector'

interface SelectedGrid {
  lonStart: number
  latStart: number
  lonEnd: number
  latEnd: number
}

export function usePoiSearch(active: Readonly<Ref<boolean>>) {
  const gridStore = useGridSelectorStore()
  const selectedGrids = computed(() => Array.from(
    gridStore.grids.values(),
    (grid: SelectedGrid): GridBounds => [grid.lonStart, grid.latStart, grid.lonEnd, grid.latEnd],
  ))
  const queryBlock = computed(() => {
    if (!selectedGrids.value.length) return '请在地图上选择网格查看商业 POI'
    if (selectedGrids.value.length > 50) return '单次最多查询 50 个网格，请减少选择的网格数量'
    return ''
  })

  const category = shallowRef('')
  const categories = shallowRef<string[]>([])
  const categoriesFailed = shallowRef(false)
  const items = shallowRef<PoiItem[]>([])
  const nextCursor = shallowRef<string | null>(null)
  const loading = shallowRef(false)
  const errorMessage = shallowRef('')
  let categoriesLoaded = false
  let categoriesRequest: AbortController | undefined
  let searchRequest: AbortController | undefined

  async function loadCategories() {
    if (categoriesLoaded || categoriesRequest || !active.value || queryBlock.value) return
    const controller = new AbortController()
    categoriesRequest = controller
    categoriesFailed.value = false
    try {
      const result = await fetchPoiCategories(controller.signal)
      if (controller.signal.aborted) return
      categories.value = result.categories
      categoriesLoaded = true
    } catch {
      if (!controller.signal.aborted) categoriesFailed.value = true
    } finally {
      if (categoriesRequest === controller) categoriesRequest = undefined
    }
  }

  async function load(append = false) {
    if (!active.value || queryBlock.value || (append && (loading.value || !nextCursor.value))) return

    searchRequest?.abort()
    const controller = new AbortController()
    searchRequest = controller
    loading.value = true
    errorMessage.value = ''
    const payload: PoiSearchPayload = { grids: selectedGrids.value }
    if (category.value) payload.category = category.value
    if (append && nextCursor.value) payload.cursor = nextCursor.value
    try {
      const result = await searchPois(payload, controller.signal)
      if (controller.signal.aborted) return
      items.value = append ? [...items.value, ...result.items] : result.items
      nextCursor.value = result.nextCursor
    } catch (error) {
      if (!controller.signal.aborted) {
        errorMessage.value = error instanceof ApiError ? error.message : '商业 POI 查询失败'
      }
    } finally {
      if (searchRequest === controller) {
        searchRequest = undefined
        loading.value = false
      }
    }
  }

  watch([active, selectedGrids, category], () => {
    searchRequest?.abort()
    searchRequest = undefined
    items.value = []
    nextCursor.value = null
    loading.value = false
    errorMessage.value = ''
    void load()
  }, { immediate: true })

  watch([active, queryBlock], ([enabled, blocked]) => {
    if (enabled && !blocked) {
      void loadCategories()
    } else {
      categoriesRequest?.abort()
      categoriesRequest = undefined
    }
  }, { immediate: true })

  onScopeDispose(() => {
    categoriesRequest?.abort()
    searchRequest?.abort()
  })

  return { category, categories, categoriesFailed, queryBlock, items, nextCursor, loading, errorMessage, load, loadCategories }
}
