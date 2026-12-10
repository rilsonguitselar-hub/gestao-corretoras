import { describe, expect, it } from 'vitest'
import { escolherModo, limparEnderecoDoSupabase } from '../../src/servicos/modoDoApp.js'

describe('limparEnderecoDoSupabase', () => {
  const base = 'https://projeto-ficticio.supabase.co'

  it('mantém o endereço que já está certo', () => {
    expect(limparEnderecoDoSupabase(base)).toBe(base)
  })

  it('tira o final da API copiado do painel, as barras e os espaços', () => {
    expect(limparEnderecoDoSupabase(`${base}/rest/v1/`)).toBe(base)
    expect(limparEnderecoDoSupabase(`${base}/rest/v1`)).toBe(base)
    expect(limparEnderecoDoSupabase(` ${base}/ `)).toBe(base)
  })

  it('devolve vazio quando não há endereço', () => {
    expect(limparEnderecoDoSupabase(undefined)).toBe('')
    expect(limparEnderecoDoSupabase('')).toBe('')
  })
})

describe('escolherModo', () => {
  it('usa o Supabase sempre que a configuração existe', () => {
    expect(escolherModo({ configurado: true, producao: false })).toBe('supabase')
    expect(escolherModo({ configurado: true, producao: true })).toBe('supabase')
  })

  it('cai na demonstração só em desenvolvimento', () => {
    expect(escolherModo({ configurado: false, producao: false })).toBe('demonstracao')
  })

  it('na publicação sem configuração mostra o erro em vez da demonstração', () => {
    expect(escolherModo({ configurado: false, producao: true })).toBe('sem_configuracao')
  })
})
