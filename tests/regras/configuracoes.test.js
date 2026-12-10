import { describe, expect, it } from 'vitest'
import {
  ALIQUOTA_PADRAO,
  MODO_ISS_PADRAO,
  lerPercentual,
  mesmasConfiguracoes,
  mostrarPercentual,
} from '../../src/regras/configuracoes.js'

describe('padrões (iguais aos da migração g0001)', () => {
  it('alíquota de 6% e ISS somado', () => {
    expect(ALIQUOTA_PADRAO).toBe(0.06)
    expect(MODO_ISS_PADRAO).toBe('somar')
  })
})

describe('lerPercentual', () => {
  it('aceita número inteiro, com vírgula, com ponto e com o símbolo %', () => {
    expect(lerPercentual('6')).toEqual({ valor: 0.06 })
    expect(lerPercentual('5,5')).toEqual({ valor: 0.055 })
    expect(lerPercentual('5.25')).toEqual({ valor: 0.0525 })
    expect(lerPercentual(' 6 % ')).toEqual({ valor: 0.06 })
    expect(lerPercentual('0')).toEqual({ valor: 0 })
    expect(lerPercentual('100')).toEqual({ valor: 1 })
  })

  it('não erra no ponto flutuante', () => {
    expect(lerPercentual('0,07')).toEqual({ valor: 0.0007 })
    expect(lerPercentual('14,99')).toEqual({ valor: 0.1499 })
  })

  it('recusa vazio, texto, negativo, mais de 100 e mais de 2 casas', () => {
    expect(lerPercentual('')).toEqual({ erro: 'vazio' })
    expect(lerPercentual('   ')).toEqual({ erro: 'vazio' })
    expect(lerPercentual('abc')).toEqual({ erro: 'invalido' })
    expect(lerPercentual('-1')).toEqual({ erro: 'invalido' })
    expect(lerPercentual('5,5,5')).toEqual({ erro: 'invalido' })
    expect(lerPercentual('100,01')).toEqual({ erro: 'fora_da_faixa' })
    expect(lerPercentual('5,555')).toEqual({ erro: 'casas' })
  })
})

describe('mostrarPercentual', () => {
  it('mostra com vírgula e sem zeros sobrando', () => {
    expect(mostrarPercentual(0.06)).toBe('6')
    expect(mostrarPercentual(0.055)).toBe('5,5')
    expect(mostrarPercentual(0.0525)).toBe('5,25')
    expect(mostrarPercentual(0)).toBe('0')
    expect(mostrarPercentual(1)).toBe('100')
  })

  it('volta ao mesmo valor quando lido de novo', () => {
    for (const fracao of [0.06, 0.055, 0.0525, 0.1499, 0.0007]) {
      expect(lerPercentual(mostrarPercentual(fracao))).toEqual({ valor: fracao })
    }
  })
})

describe('mesmasConfiguracoes', () => {
  it('compara alíquota (com a precisão do banco) e modo do ISS', () => {
    expect(mesmasConfiguracoes({ aliquota: 0.06, modoIss: 'somar' }, { aliquota: 0.0600, modoIss: 'somar' })).toBe(true)
    expect(mesmasConfiguracoes({ aliquota: 0.06, modoIss: 'somar' }, { aliquota: 0.05, modoIss: 'somar' })).toBe(false)
    expect(mesmasConfiguracoes({ aliquota: 0.06, modoIss: 'somar' }, { aliquota: 0.06, modoIss: 'abater_do_imposto' })).toBe(false)
  })
})
