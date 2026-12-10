<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { academies, accessEntriesFor } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { homeRouteFor } from '@/router'
import type { AcademyId } from '@/types/domain'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import BaseInput from '@/components/base/BaseInput.vue'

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
          class="flex cursor-pointer flex-col rounded-lg bg-white p-4"
          :class="
            selectedAcademyId === academy.id
              ? 'ring-2 ring-sky-600'
              : 'ring-1 ring-slate-200 hover:bg-slate-50'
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

    <div class="mx-auto max-w-md">
      <BaseCard title="Sign in" subtitle="Username and password are both the last name.">
        <!--
          A real <form> with @submit.prevent instead of a button with @click:
          only then does Enter in a field work, and password managers
          recognise it.
        -->
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <BaseInput
            v-model="username"
            label="Username"
            autocomplete="username"
            placeholder="e.g. yoda"
            @update:model-value="auth.clearError()"
          />
          <BaseInput
            v-model="password"
            label="Password"
            type="password"
            autocomplete="current-password"
            :error="error"
          />
          <BaseButton type="submit" block>Sign in</BaseButton>
        </form>

        <div class="mt-4 border-t border-slate-200 pt-4">
          <BaseButton variant="secondary" block @click="accountsOpen = true">
            Show accounts of {{ selectedAcademy.shortName }}
          </BaseButton>
        </div>
      </BaseCard>

      <p class="mt-6 text-center text-xs text-slate-500">
        All assessments live in this browser only.
        <button type="button" class="underline hover:text-slate-800" @click="resetData">
          Reset demo data
        </button>
      </p>
    </div>

    <BaseDialog
      v-model="accountsOpen"
      :title="`Accounts — ${selectedAcademy.name}`"
      description="Picking one fills in username and password. Both are the last name, lowercased."
    >
      <ul class="divide-y divide-slate-200">
        <li v-for="entry in accounts" :key="entry.id">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-sky-700"
            @click="pickLogin(entry.login)"
          >
            <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
              {{
                entry.isLecturer ? `${entry.name} (${selectedAcademy.lecturerLabel})` : entry.name
              }}
            </span>
            <code class="shrink-0 font-mono text-xs text-slate-500">{{ entry.login }}</code>
          </button>
        </li>
      </ul>
    </BaseDialog>
  </div>
</template>
