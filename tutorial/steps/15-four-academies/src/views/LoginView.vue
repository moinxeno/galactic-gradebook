<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { academies, accessEntriesFor } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { homeRouteFor } from '@/router'
import type { AcademyId } from '@/types/domain'

const auth = useAuthStore()
const gradesStore = useGradesStore()
const router = useRouter()
const route = useRoute()

// storeToRefs, NOT `const { error } = auth`: plain destructuring grabs the
// value once, and the connection to the store is gone.
const { error } = storeToRefs(auth)

const username = ref('')
const password = ref('')
const accountsOpen = ref(false)

/** Which academy the accounts list shows. Chapter 18 also switches the design with it. */
const selectedAcademyId = ref<AcademyId>('jedi')
const selectedAcademy = computed(() => academies.require(selectedAcademyId.value))

// A computed, not a constant: picking another academy recomputes the list.
const accounts = computed(() => accessEntriesFor(selectedAcademyId.value))

function handleSubmit() {
  if (!auth.login(username.value, password.value)) {
    password.value = ''
    return
  }

  // `redirect` comes from the guard when someone opened a protected URL
  // directly. It's a query parameter and therefore controlled from outside, so
  // accept only a path within this app. `router.push` never leaves the site,
  // but `window.location` would - and `//example.com` also starts with "/".
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    router.push(redirect)
    return
  }

  router.push(homeRouteFor(auth.role!))
}

/** Copies an account from the list into both fields. */
function pickLogin(login: string) {
  username.value = login
  password.value = login
  auth.clearError()
  accountsOpen.value = false
}

function resetData() {
  const confirmed = window.confirm(
    'All recorded assessments will be restored to their shipped state. Continue?',
  )
  if (confirmed) gradesStore.resetAll()
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-8">
    <!--
      Real radio buttons instead of four <button>s: grouping, arrow-key
      navigation and focus behaviour come from the browser this way. Only the
      <label> is visible; the input sits next to it as sr-only.
    -->
    <fieldset>
      <legend class="mb-3 w-full text-center text-sm font-medium text-slate-500">
        Choose an academy
      </legend>

      <div class="grid gap-3 sm:grid-cols-2">
        <label
          v-for="academy in academies.all()"
          :key="academy.id"
          class="flex cursor-pointer flex-col rounded-lg border bg-white p-4"
          :class="
            selectedAcademyId === academy.id
              ? 'border-sky-600 ring-1 ring-sky-600'
              : 'border-slate-200 hover:bg-slate-50'
          "
        >
          <input
            v-model="selectedAcademyId"
            type="radio"
            name="academy"
            :value="academy.id"
            class="sr-only"
          />
          <span class="font-medium">{{ academy.name }}</span>
          <span class="mt-0.5 text-xs text-slate-500 italic">“{{ academy.motto }}”</span>
        </label>
      </div>
    </fieldset>

    <div class="mx-auto max-w-sm rounded-lg border border-slate-200 bg-white p-6">
      <h2 class="text-xl font-semibold">Sign in</h2>
      <p class="mt-1 text-sm text-slate-500">Username and password are both the last name.</p>

      <!--
      A real <form> with @submit.prevent instead of a button with @click: only
      then does Enter in a field work, and password managers recognise it.
    -->
      <form class="mt-4 space-y-4" @submit.prevent="handleSubmit">
        <label class="block text-sm font-medium">
          Username
          <input
            v-model="username"
            autocomplete="username"
            placeholder="e.g. yoda"
            class="mt-1 block w-full rounded border border-slate-300 px-3 py-2"
            @input="auth.clearError()"
          />
        </label>
        <label class="block text-sm font-medium">
          Password
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            class="mt-1 block w-full rounded border px-3 py-2"
            :class="error ? 'border-red-500' : 'border-slate-300'"
          />
        </label>
        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <button
          type="submit"
          class="w-full rounded bg-slate-800 px-4 py-2 font-medium text-white hover:bg-slate-700"
        >
          Sign in
        </button>
      </form>

      <div class="mt-4 border-t border-slate-200 pt-4">
        <button
          type="button"
          class="text-sm text-sky-700 hover:underline"
          :aria-expanded="accountsOpen"
          @click="accountsOpen = !accountsOpen"
        >
          {{ accountsOpen ? 'Hide accounts' : `Show accounts of ${selectedAcademy.shortName}` }}
        </button>

        <ul v-if="accountsOpen" class="mt-2 divide-y divide-slate-200">
          <li v-for="entry in accounts" :key="entry.id">
            <button
              type="button"
              class="flex w-full items-center justify-between py-2 text-left text-sm hover:text-sky-700"
              @click="pickLogin(entry.login)"
            >
              <span :class="entry.isLecturer && 'font-medium'">
                {{
                  entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
                }}
              </span>
              <code class="font-mono text-xs text-slate-500">{{ entry.login }}</code>
            </button>
          </li>
        </ul>
      </div>

      <p class="mt-6 text-center text-xs text-slate-500">
        All assessments live in this browser only.
        <button type="button" class="underline hover:text-slate-800" @click="resetData">
          Reset demo data
        </button>
      </p>
    </div>
  </div>
</template>
