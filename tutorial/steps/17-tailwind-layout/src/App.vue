<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
</script>

<template>
  <div class="min-h-dvh">
    <AppNav />
    <!-- Mobile first: px-4 on a phone, the max width only bites on wide screens. -->
    <main class="mx-auto max-w-5xl px-4 py-8">
      <!-- The router renders the view that matches the URL here. -->
      <RouterView />
    </main>
  </div>
</template>
