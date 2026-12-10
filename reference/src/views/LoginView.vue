<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { academies, accessEntriesFor } from '@/data/seed'
import { useAuthStore } from '@/stores/auth'
import { useGradesStore } from '@/stores/grades'
import { homeRouteFor } from '@/router'
import { useAcademyPreview } from '@/composables/useAcademyTheme'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AcademyEmblem from '@/components/AcademyEmblem.vue'

const { t } = useI18n()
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

// Shared state from the composable: the same choice that switches the theme.
// That's why a v-model is enough here - the recoloring happens elsewhere.
const { previewAcademyId: selectedAcademyId } = useAcademyPreview()
const selectedLabels = useAcademyLabels(selectedAcademyId)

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
  const confirmed = window.confirm(t('login.resetConfirm'))
  if (confirmed) gradesStore.resetAll()
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-8">
    <div class="text-center">
      <h1 class="text-2xl font-semibold">{{ t('app.name') }}</h1>
      <p class="mt-1 text-sm text-ink-soft">{{ t('app.tagline') }}</p>
    </div>

    <!--
      Real radio buttons instead of four <button>s: grouping, arrow-key
      navigation and focus behaviour come from the browser this way. Only the
      <label> is visible; the input sits next to it as sr-only.
    -->
    <fieldset>
      <legend class="mb-3 w-full text-center text-sm font-medium text-ink-soft">
        {{ t('login.chooseAcademy') }}
      </legend>

      <div class="grid gap-3 sm:grid-cols-2">
        <label
          v-for="academy in academies.all()"
          :key="academy.id"
          class="flex cursor-pointer items-start gap-3 rounded-card bg-surface p-4 transition-colors"
          :class="
            selectedAcademyId === academy.id
              ? 'ring-2 ring-link'
              : 'ring-1 ring-line hover:bg-surface-2'
          "
        >
          <input
            v-model="selectedAcademyId"
            type="radio"
            name="academy"
            :value="academy.id"
            class="sr-only"
          />
          <span
            class="mt-0.5 block h-8 w-8 shrink-0"
            :class="selectedAcademyId === academy.id ? 'text-link' : 'text-ink-soft'"
          >
            <AcademyEmblem :academy-id="academy.id" />
          </span>
          <span class="min-w-0">
            <span class="block font-medium">{{ t(`academies.${academy.id}.name`) }}</span>
            <!--
              <q> instead of hard-coded quotation marks: the browser picks the
              right ones from <html lang> - “…” in English, „…“ in German.
            -->
            <q class="mt-0.5 block text-xs text-ink-soft italic">
              {{ t(`academies.${academy.id}.motto`) }}
            </q>
          </span>
        </label>
      </div>
    </fieldset>

    <div class="mx-auto max-w-md">
      <BaseCard :title="t('login.title')" :subtitle="t('login.subtitle')">
        <!--
          A real <form> with @submit.prevent instead of a button with @click:
          only then does Enter in a field work, and password managers
          recognise it.
        -->
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <BaseInput
            v-model="username"
            :label="t('login.username')"
            autocomplete="username"
            :placeholder="t('login.usernamePlaceholder')"
            @update:model-value="auth.clearError()"
          />
          <BaseInput
            v-model="password"
            :label="t('login.password')"
            type="password"
            autocomplete="current-password"
            :error="error === null ? null : t(error)"
          />
          <BaseButton type="submit" block>{{ t('login.submit') }}</BaseButton>
        </form>

        <div class="mt-4 border-t border-line pt-4">
          <BaseButton variant="secondary" block @click="accountsOpen = true">
            {{ t('login.showAccounts', { academy: selectedLabels.shortName.value }) }}
          </BaseButton>
        </div>
      </BaseCard>

      <p class="mt-6 text-center text-xs text-ink-soft">
        {{ t('login.localOnly') }}
        <button type="button" class="underline hover:text-ink" @click="resetData">
          {{ t('login.resetData') }}
        </button>
      </p>
    </div>

    <BaseDialog
      v-model="accountsOpen"
      :title="t('login.accountsTitle', { academy: selectedLabels.name.value })"
      :description="t('login.accountsHint')"
    >
      <ul class="divide-y divide-line">
        <li v-for="entry in accounts" :key="entry.id">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:text-link"
            @click="pickLogin(entry.login)"
          >
            <span class="min-w-0 truncate" :class="entry.isLecturer && 'font-medium'">
              {{
                entry.isLecturer
                  ? `${entry.name} (${selectedLabels.lecturerLabel.value})`
                  : entry.name
              }}
            </span>
            <code class="shrink-0 font-mono text-xs text-ink-soft">{{ entry.login }}</code>
          </button>
        </li>
      </ul>
    </BaseDialog>
  </div>
</template>
