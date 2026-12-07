<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useAcademyLabels } from '@/composables/useAcademyLabels'
import BaseButton from '@/components/base/BaseButton.vue'
import AcademyEmblem from '@/components/AcademyEmblem.vue'
import LanguageSelect from '@/components/LanguageSelect.vue'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()

// storeToRefs, NOT `const { currentUser } = auth`: plain destructuring grabs
// the value once, and the navigation would never update.
const { currentUser, academy, isLecturer } = storeToRefs(auth)
const labels = useAcademyLabels(() => academy.value?.id)

function handleLogout() {
  auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <!-- bg-surface/85: the token at 85 % opacity. With backdrop-blur the page shines through. -->
  <header class="border-b border-line bg-surface/85 backdrop-blur">
    <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
      <RouterLink :to="{ name: 'home' }" class="flex items-center gap-2.5">
        <!-- The crest inherits text-link through currentColor - and follows the theme. -->
        <span v-if="academy" class="block h-7 w-7 text-link">
          <AcademyEmblem :academy-id="academy.id" />
        </span>
        <span class="text-sm font-semibold tracking-tight">
          {{ academy ? labels.shortName.value : t('app.name') }}
        </span>
      </RouterLink>

      <!-- One link per role. `active-class` applies while the route matches. -->
      <nav v-if="currentUser" class="flex items-center gap-1 text-sm">
        <RouterLink
          :to="isLecturer ? { name: 'lecturer-subjects' } : { name: 'student-dashboard' }"
          class="rounded-card px-3 py-1.5 text-ink-soft hover:bg-surface-2"
          active-class="bg-surface-2 font-medium text-ink"
        >
          {{ isLecturer ? labels.subjectLabel(2) : t('nav.myAssessments') }}
        </RouterLink>
      </nav>

      <div class="ml-auto flex items-center gap-3">
        <!-- `hidden sm:inline`: on a phone the greeting gives way to the button. -->
        <span v-if="currentUser" class="hidden text-sm text-ink-soft sm:inline">
          {{ t('nav.greeting', { name: currentUser.firstName }) }}
        </span>
        <!-- Always there - before signing in too. -->
        <LanguageSelect />
        <BaseButton v-if="currentUser" variant="ghost" @click="handleLogout">
          {{ t('nav.signOut') }}
        </BaseButton>
      </div>
    </div>
  </header>
</template>
