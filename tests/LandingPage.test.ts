import { mount } from '@vue/test-utils'
import { afterEach, assert, describe, expect, it } from 'vitest'
import App from '@/App.vue'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('landing page', () => {
  it('introduces the subject and makes the unfinished status explicit', () => {
    const wrapper = mount(App)

    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('The Art of Being Thin.')
    expect(wrapper.text()).toContain('Asymmetric Travelling Salesman Problem')
    expect(wrapper.text()).toContain('Work in progress')
    expect(wrapper.get('svg[role="img"] desc').text()).toContain('A fixed illustration')

    wrapper.unmount()
  })

  it('provides working section targets and a safe source-code link', () => {
    const wrapper = mount(App, { attachTo: document.body })

    for (const link of wrapper.findAll('a[href^="#"]')) {
      const href = link.attributes('href')
      assert(href)
      expect(document.querySelector(href)).not.toBeNull()
    }

    const source = wrapper.get('a[target="_blank"]')
    expect(source.attributes('href')).toBe('https://github.com/JordanWarne04/ThinSpanningTrees')
    expect(source.attributes('rel')).toContain('noopener')
    expect(source.text()).toContain('opens in a new tab')
    expect(wrapper.find('button').exists()).toBe(false)

    wrapper.unmount()
  })
})
