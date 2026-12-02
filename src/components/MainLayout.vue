<script setup lang="ts">
import { ref, provide, computed } from 'vue'
import TopActionBar from './TopActionBar.vue'
import MobileMap from './MobileMap.vue'
import BottomPanel from './BottomPanel.vue'
import MinePage from './MinePage.vue'

const mapRef = ref<InstanceType<typeof MobileMap> | null>(null)
provide('mapRef', mapRef)

// Tab bar
const activeTab = ref('home')
const offlineDemo = import.meta.env.VITE_OFFLINE_DEMO === 'true'

// Bottom panel drag state
const panelState = ref(0)
const snapHeights = [0.12, 0.42, 0.72]
const panelHeight = computed(() => snapHeights[panelState.value])

let drag: { pointerId: number; startY: number; snapY: number; moved: boolean } | null = null
let suppressPointerClick = false

function onPanelPointerDown(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  const handle = event.currentTarget as HTMLButtonElement
  handle.setPointerCapture(event.pointerId)
  drag = { pointerId: event.pointerId, startY: event.clientY, snapY: event.clientY, moved: false }
  suppressPointerClick = false
}

function onPanelPointerMove(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) return
  if (Math.abs(drag.startY - event.clientY) > 8) drag.moved = true
  const threshold = window.innerHeight * 0.08
  const steps = Math.trunc((drag.snapY - event.clientY) / threshold)
  if (!steps) return
  panelState.value = Math.max(0, Math.min(snapHeights.length - 1, panelState.value + steps))
  drag.snapY -= steps * threshold
}

function finishPanelDrag(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) return
  if (event.type === 'pointerup') onPanelPointerMove(event)
  suppressPointerClick = drag.moved || event.type !== 'pointerup'
  drag = null
}

function togglePanel(event: MouseEvent) {
  // A captured pointer can still generate a click after dragging.
  if (event.detail > 0 && suppressPointerClick) return
  panelState.value = panelState.value === 0 ? 1 : 0
}
</script>

<template>
  <div class="main-layout">
    <div v-if="offlineDemo" class="deployment-notice" role="status">
      收藏和跟进保存到数据库，当前所有使用者共享。地图范围查询仅包含已具备经纬度的数据。
    </div>
    <!-- 首页 -->
    <template v-if="activeTab === 'home'">
      <TopActionBar class="top-bar" />
      <div class="map-workspace">
        <div class="map-area">
          <MobileMap ref="mapRef" />
        </div>
        <div class="bottom-panel-wrapper" :style="{ height: `${panelHeight * 100}%` }">
          <button
            type="button"
            class="panel-handle"
            :aria-label="panelState === 0 ? '展开结果面板' : '收起结果面板'"
            :aria-expanded="panelState > 0"
            aria-controls="home-results-panel"
            @pointerdown="onPanelPointerDown"
            @pointermove="onPanelPointerMove"
            @pointerup="finishPanelDrag"
            @pointercancel="finishPanelDrag"
            @lostpointercapture="finishPanelDrag"
            @click="togglePanel"
          >
            <span class="handle-bar" aria-hidden="true"></span>
          </button>
          <BottomPanel id="home-results-panel" class="panel-content" />
        </div>
      </div>
    </template>

    <!-- 我的 -->
    <MinePage v-else />

    <!-- Tab bar -->
    <van-tabbar v-model="activeTab" :fixed="false" active-color="#1989fa">
      <van-tabbar-item name="home" icon="home-o">首页</van-tabbar-item>
      <van-tabbar-item name="mine" icon="user-o">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
}

.top-bar {
  flex-shrink: 0;
  position: relative;
  z-index: 1000;
}

.deployment-notice {
  flex-shrink: 0;
  padding: 6px 12px;
  background: #fff4d6;
  color: #664500;
  font-size: 12px;
  line-height: 1.5;
}

.map-workspace {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.map-area {
  flex: 1;
  min-height: 0;
  position: relative;
  z-index: 0;
  overflow: hidden;
}

.bottom-panel-wrapper {
  position: relative;
  z-index: 900;
  background: #fff;
  border-radius: 12px 12px 0 0;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  flex: none;
  transition: height 0.25s ease-out;
}

.panel-handle {
  display: flex;
  justify-content: center;
  padding: 10px 0 6px;
  width: 100%;
  border: 0;
  border-radius: inherit;
  background: transparent;
  cursor: grab;
  touch-action: none;
  user-select: none;
  flex-shrink: 0;
}

.panel-handle:active {
  cursor: grabbing;
}

.handle-bar {
  width: 36px;
  height: 5px;
  border-radius: 3px;
  background: #c8c9cc;
}

.panel-content {
  flex: 1;
  overflow: hidden;
  min-height: 0;
}
</style>
