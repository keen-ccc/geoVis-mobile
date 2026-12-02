<script setup lang="ts">
import { toRef } from 'vue'
import { usePoiSearch } from '@/composables/usePoiSearch'
import type { PoiItem } from '@/services/api'

const props = defineProps<{ active: boolean }>()
const { category, categories, categoriesFailed, queryBlock, items, nextCursor, loading, errorMessage, load, loadCategories } =
  usePoiSearch(toRef(props, 'active'))

function displayAddress(item: PoiItem) {
  return item.address || [item.cityname, item.adname].filter(Boolean).join(' ') || '暂无地址'
}
</script>

<template>
  <div class="poi-data">
    <div v-if="queryBlock" class="empty-state">
      <van-icon name="location-o" size="36" color="#c8c9cc" aria-hidden="true" />
      <p>{{ queryBlock }}</p>
    </div>
    <template v-else>
      <label v-if="categories.length" class="category-filter">
        <span>POI 分类</span>
        <select v-model="category" class="category-select">
          <option value="">全部分类</option>
          <option v-for="name in categories" :key="name" :value="name">{{ name }}</option>
        </select>
      </label>
      <div v-else-if="categoriesFailed" class="center-row">
        <van-button plain size="small" @click="loadCategories()">重新加载分类</van-button>
      </div>

      <div v-if="loading && !items.length" class="empty-state" role="status">
        <van-loading size="24px">正在查询商业 POI</van-loading>
      </div>
      <p v-else-if="!items.length && !errorMessage" class="empty-state" role="status">所选网格内暂无符合条件的商业 POI</p>

      <ul v-if="items.length" class="poi-list">
        <li v-for="item in items" :key="item.id" class="poi-item">
          <div class="poi-title">
            <span class="poi-name">{{ item.name }}</span>
            <van-tag plain type="primary">{{ item.category }}</van-tag>
          </div>
          <p class="poi-address">{{ displayAddress(item) }}</p>
        </li>
      </ul>

      <div v-if="errorMessage" class="center-row">
        <p class="error-message" role="alert">{{ errorMessage }}</p>
        <van-button plain size="small" type="primary" @click="load(items.length > 0)">重试</van-button>
      </div>
      <div v-else-if="nextCursor" class="center-row">
        <van-button plain size="small" type="primary" :loading="loading" @click="load(true)">加载更多</van-button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.poi-data {
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
  color: var(--color-text-secondary);
  font-size: 13px;
  text-align: center;
}

.category-filter {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px 16px;
  font-size: 13px;
  border-bottom: 1px solid #ebedf0;
}

.category-select {
  flex: 1;
  min-width: 0;
  min-height: 36px;
  padding: 4px 8px;
  border: 1px solid #dcdee0;
  border-radius: 6px;
  background: #fff;
  color: inherit;
  font: inherit;
}

.poi-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.poi-item {
  padding: 10px 16px;
  border-bottom: 1px solid #ebedf0;
}

.poi-title {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.poi-name {
  color: #323233;
  font-size: 14px;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.poi-address {
  margin: 4px 0 0;
  color: var(--color-text-secondary);
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.center-row {
  padding: 10px 16px;
  text-align: center;
}

.error-message {
  margin: 0 0 8px;
  color: #b42318;
  font-size: 13px;
}
</style>
