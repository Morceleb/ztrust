<!-- src/components/ResourceCategory.vue -->
<template>
    <section class="category">
        <h3 class="category-title">
            <i :class="['icon', `icon-${type}`]"></i>
            {{ title }} ({{ items.length }})
        </h3>

        <p v-if="visitMessage" role="status">{{ visitMessage }}</p>
        <div class="resource-grid" :class="viewMode">
            <div v-for="item in items" :key="item.id" class="resource-card clickable" :class="viewMode"
                @click="handleCardClick(item)">
                <img :src="item.icon || defaultIcon" alt="icon" class="card-icon" @error="handleImageError($event)" />
                <div class="card-content">
                    <div class="card-name">{{ item.name }}</div>
                    <div class="card-method" :class="methodClass(item.allowMethod || item.allow_method)">
                        {{ item.allowMethod || item.allow_method }}
                    </div>
                </div>
            </div>
        </div>
    </section>

</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

import './index.css'
import { isManaged, visit } from '../../utils/terminalVisit.mjs'
const visitMessage = ref('')
const access = new AbortController()
onBeforeUnmount(() => access.abort())

import defaultIcon from '@/assets/vue.svg'

import request from '../../utils/request'

const props = defineProps({
    type: { type: String, required: true },
    title: { type: String, required: true },
    items: { type: Array, required: true },
    viewMode: { type: String, default: 'square' } // 'square' | 'horizontal'
})

onMounted(() => {
    console.log('[ResourceCategory] onMounted, item count:', props.items?.length || 0)
})

// 图片错误 fallback
const handleImageError = (e) => {
    e.target.src = defaultIcon
}

// 方法标签类名
const methodClass = (method) => {
    const m = (method || '').toString().toLowerCase()
    return m
}

// 统一点击处理
const handleCardClick = async (item) => {
    if (isManaged(localStorage.getItem('companyAddress') || import.meta.env.VITE_API_BASE_URL)) {
        visitMessage.value = '正在申请访问…'
        visitMessage.value = item.name + ' · ' + await visit(item, request, access.signal)
        return
    }
    visitMessage.value = '受管入口未确认，已停止访问'
}

</script>
