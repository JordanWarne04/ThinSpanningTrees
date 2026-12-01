import { mount } from '@vue/test-utils'
import { afterEach, assert, describe, expect, it } from 'vitest'
import App from '@/App.vue'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('landing page', () => {
  it('introduces the subject and opens with the tree paradox', () => {
    const wrapper = mount(App)

    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('The Art of Being Thin.')
    expect(wrapper.text()).toContain('Asymmetric Travelling Salesman Problem')
    expect(wrapper.text()).toContain('Why a tree helps with a problem about circles')
    expect(wrapper.get('svg[role="img"] desc').text()).toContain('A fixed illustration')

    const characters = wrapper.findAll('#project button[aria-pressed]')
    expect(characters).toHaveLength(3)
    expect(characters.map(b => b.text())).toEqual([
      expect.stringContaining('THE TOUR'),
      expect.stringContaining('THE SHADOW'),
      expect.stringContaining('THE TREE'),
    ])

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

    wrapper.unmount()
  })
})
