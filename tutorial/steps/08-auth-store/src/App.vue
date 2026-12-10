<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function signOut() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <main class="mx-auto max-w-3xl space-y-6 p-8">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold text-slate-800">Galactic Gradebook</h1>
      <button
        v-if="auth.isAuthenticated"
        type="button"
        class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200"
        @click="signOut"
      >
        Sign out
      </button>
    </div>
    <!-- The router renders the view that matches the URL here. -->
    <RouterView />
  </main>
</template>
