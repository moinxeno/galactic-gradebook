<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
</script>

<template>
  <div class="min-h-dvh bg-slate-50">
    <AppNav />
    <main class="mx-auto max-w-3xl p-8">
      <!-- The router renders the view that matches the URL here. -->
      <RouterView />
    </main>
  </div>
</template>
