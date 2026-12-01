import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import App from '@/App.vue'
import { usePresentation } from '@/composables/presentation'

afterEach(() => {
  usePresentation().exit()
  document.body.innerHTML = ''
})

describe('table of contents', () => {
  it('links every listed section to an element on the page', () => {
    const wrapper = mount(App, { attachTo: document.body })

    const toc = wrapper.get('aside nav[aria-label="Table of contents"]')
    const links = toc.findAll('a')
    expect(links.length).toBeGreaterThanOrEqual(5)
    for (const link of links) {
      const href = link.attributes('href')!
      expect(document.querySelector(href)).not.toBeNull()
    }

    wrapper.unmount()
  })
})

describe('presentation mode', () => {
  it('hides the chrome and table of contents, and restores them on exit', async () => {
    const wrapper = mount(App, { attachTo: document.body })

    expect(wrapper.find('header').exists()).toBe(true)
    await wrapper.get('button[aria-label="Enter presentation mode"]').trigger('click')

    expect(wrapper.find('header').exists()).toBe(false)
    expect(wrapper.find('footer').exists()).toBe(false)
    expect(wrapper.find('aside').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Open table of contents"]').exists()).toBe(true)

    const previous = wrapper.get('button[aria-label="Previous section"]')
    const next = wrapper.get('button[aria-label="Next section"]')
    expect(previous.attributes('title')).toContain('left arrow')
    expect(next.attributes('title')).toContain('right arrow')
    expect(previous.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeUndefined()

    await wrapper.get('button[aria-label="Exit presentation mode"]').trigger('click')
    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)

    wrapper.unmount()
  })

  it('exits when Escape is pressed', async () => {
    const wrapper = mount(App, { attachTo: document.body })

    await wrapper.get('button[aria-label="Enter presentation mode"]').trigger('click')
    expect(wrapper.find('header').exists()).toBe(false)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('header').exists()).toBe(true)

    wrapper.unmount()
  })
})
