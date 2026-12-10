import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { academies, users } from '@/data/seed'
import { toUsername } from '@/lib/strings'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { Academy, User } from '@/types/domain'

const SESSION_KEY = 'gradebook.session'

/**
 * Setup store: the function is shaped like a `<script setup>`.
 * `ref` -> state, `computed` -> getters, plain functions -> actions.
 * Whatever you return at the end is visible from outside.
 *
 * CAUTION - this is NOT real authentication. Username and password are both
 * the last name, and the check runs in the browser. A learning exercise; real
 * sign-in happens server-side against hashed passwords.
 */
export const useAuthStore = defineStore('auth', () => {
  /** Only the ID gets persisted, not the whole user object. */
  const currentUserId = useLocalStorage<string | null>(SESSION_KEY, null)
  /**
   * A message KEY, not a message: the store stays language-free, just like
   * `lib/`. The view translates it with `t(error)`.
   */
  const error = ref<'login.failed' | null>(null)

  /**
   * The user object is read fresh from the master data on every access.
   * Storing it would create a second source of truth that goes stale after
   * the next data change.
   */
  const currentUser = computed<User | null>(() => {
    if (currentUserId.value === null) return null
    return users.byId(currentUserId.value) ?? null
  })

  /**
   * The signed-in user's academy - the app's pivot point.
   *
   * Everything else follows from it: which subjects are visible, who shows up
   * in the comparison, how grades are labelled, and (chapter 18) which design
   * applies. Hence derived and not stored: one source of truth.
   */
  const academy = computed<Academy | null>(() => {
    const user = currentUser.value
    return user === null ? null : (academies.byId(user.academyId) ?? null)
  })

  const isAuthenticated = computed(() => currentUser.value !== null)
  const role = computed(() => currentUser.value?.role ?? null)
  const isLecturer = computed(() => role.value === 'lecturer')
  const isStudent = computed(() => role.value === 'student')

  /**
   * Sign-in. Returns `true` on success; on failure the message key is in `error`.
   * Deliberately no `throw`: a wrong password is a normal outcome, not an
   * exceptional one.
   */
  function login(username: string, password: string): boolean {
    const normalized = toUsername(username)

    const match = users.find((user) => toUsername(user.lastName) === normalized)

    // The same message for an unknown user: don't reveal which part was wrong.
    // (With real sign-in that's a security principle.)
    if (match === undefined || toUsername(password) !== normalized) {
      error.value = 'login.failed'
      return false
    }

    currentUserId.value = match.id
    error.value = null
    return true
  }

  function logout(): void {
    currentUserId.value = null
    error.value = null
  }

  function clearError(): void {
    error.value = null
  }

  return {
    currentUserId,
    currentUser,
    academy,
    error,
    isAuthenticated,
    role,
    isLecturer,
    isStudent,
    login,
    logout,
    clearError,
  }
})
