import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GradeInput from '@/components/GradeInput.vue'
import type { Grade } from '@/types/domain'

function mountInput(modelValue: Grade | null = null) {
  return mount(GradeInput, {
    props: { modelValue, label: 'Grade for a test person' },
  })
}

describe('GradeInput', () => {
  it('shows the value passed in', () => {
    expect(mountInput(3).get('input').element.value).toBe('3')
  })

  it('shows a missing grade as an empty field', () => {
    expect(mountInput(null).get('input').element.value).toBe('')
  })

  it('reports a valid input upward', async () => {
    const wrapper = mountInput(null)

    await wrapper.get('input').setValue('2')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2])
  })

  it('reports a cleared field as null', async () => {
    const wrapper = mountInput(4)

    await wrapper.get('input').setValue('')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
  })

  it('does NOT pass invalid input upward', async () => {
    const wrapper = mountInput(2)

    await wrapper.get('input').setValue('9')

    // The error is shown, but the model stays valid - that's the central
    // promise of this component.
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.text()).toContain('only 1–5')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
  })

  it('drops invalid input when the field is left', async () => {
    const wrapper = mountInput(2)
    await wrapper.get('input').setValue('9')

    await wrapper.get('input').trigger('blur')

    // The field shows what actually counts again.
    expect(wrapper.get('input').element.value).toBe('2')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('false')
  })

  it('takes over changes from outside', async () => {
    const wrapper = mountInput(1)

    // Happens for real on "Fill at random" and when switching subjects.
    await wrapper.setProps({ modelValue: 5 })

    expect(wrapper.get('input').element.value).toBe('5')
  })
})
