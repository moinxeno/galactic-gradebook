<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

// storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
// the value once, and the navigation would never update.
const { currentUser, academy, isLecturer } = storeToRefs(auth)

function handleLogout() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-3xl items-center gap-6 px-8 py-3">
      <RouterLink :to="{ name: 'home' }" class="font-semibold text-slate-800">
        Galactic Gradebook
      </RouterLink>

      <!-- One link per role. `active-class` applies while the route matches. -->
      <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
        <RouterLink
          :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
          class="rounded px-3 py-1.5 text-slate-600 hover:bg-slate-100"
          active-class="bg-slate-100 font-medium text-slate-900"
        >
          {{ isLecturer ? `${academy?.subjectLabel ?? 'Subject'}s` : 'My assessments' }}
        </RouterLink>
      </nav>

      <div v-if="currentUser" class="ml-auto flex items-center gap-3">
        <span class="text-sm text-slate-500">
          Hello {{ currentUser.firstName }}
          <span v-if="academy" class="text-slate-400">· {{ academy.shortName }}</span>
        </span>
        <button
          type="button"
          class="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          @click="handleLogout"
        >
          Sign out
        </button>
      </div>
    </div>
  </header>
</template>
