import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guardarMenuFixado, lerMenuFixado } from '../../src/servicos/menuPreferido.js'

// Menu lateral fixo ou recolhido, guardado no navegador (decisão 190 do Painel).
describe('menu preferido', () => {
  beforeEach(() => {
    const dados = new Map()
    vi.stubGlobal('localStorage', { getItem: (c) => (dados.has(c) ? dados.get(c) : null), setItem: (c, v) => dados.set(c, String(v)) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('começa recolhido e lembra quando é fixado', () => {
    expect(lerMenuFixado()).toBe(false)
    guardarMenuFixado(true)
    expect(lerMenuFixado()).toBe(true)
    guardarMenuFixado(false)
    expect(lerMenuFixado()).toBe(false)
  })

  it('guarda com o prefixo do módulo, separado do Painel', () => {
    guardarMenuFixado(true)
    expect(localStorage.getItem('gestao-apolices:menu-fixado')).toBe('sim')
    expect(localStorage.getItem('painel-cobranca:menu-fixado')).toBeNull()
  })

  it('funciona sem armazenamento', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } })
    expect(lerMenuFixado()).toBe(false)
    expect(() => guardarMenuFixado(true)).not.toThrow()
  })
})
