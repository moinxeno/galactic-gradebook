import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseDialog from '@/components/base/BaseDialog.vue'

function mountDialog(modelValue = false) {
  return mount(BaseDialog, {
    props: { modelValue, title: 'Accounts' },
    slots: { default: '<p>Content</p>' },
    attachTo: document.body,
  })
}

describe('BaseDialog', () => {
  it('starts closed', () => {
    expect(mountDialog(false).get('dialog').element.open).toBe(false)
  })

  it('opens when the model turns true', async () => {
    const wrapper = mountDialog(false)

    await wrapper.setProps({ modelValue: true })

    expect(wrapper.get('dialog').element.open).toBe(true)
  })

  it('closes again', async () => {
    const wrapper = mountDialog(false)
    await wrapper.setProps({ modelValue: true })

    await wrapper.setProps({ modelValue: false })

    expect(wrapper.get('dialog').element.open).toBe(false)
  })

  it('reports back when the browser closes it itself', async () => {
    // The case that breaks silently without the @close handler: Escape closes
    // the native <dialog> without Vue noticing. The model would stay true -
    // and another click on the opening button would do nothing.
    const wrapper = mountDialog(true)

    wrapper.get('dialog').element.dispatchEvent(new Event('close'))

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('closes on a click on the backdrop', async () => {
    const wrapper = mountDialog(true)

    // A click on the <dialog> itself is a click outside - the content lives
    // in child elements.
    await wrapper.get('dialog').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false])
  })

  it('leaves clicks inside the content alone', async () => {
    const wrapper = mountDialog(true)

    await wrapper.get('p').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows title and slot content', () => {
    const wrapper = mountDialog(true)

    expect(wrapper.text()).toContain('Accounts')
    expect(wrapper.text()).toContain('Content')
  })
})
