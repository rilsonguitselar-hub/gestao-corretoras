import { describe, expect, it } from 'vitest'
import { perfilDaSessao, podeVerConfiguracoes, produtorDaSessao } from '../../src/servicos/perfil.js'

const sessaoCom = (appMetadata) => ({ user: { app_metadata: appMetadata } })

// Perfis do módulo (decisão G3): sem a chave, admin, como gestao.perfil_atual().
describe('perfilDaSessao', () => {
  it('sem a chave (ou vazia) é admin', () => {
    expect(perfilDaSessao(sessaoCom({ corretora_id: 'x' }))).toBe('admin')
    expect(perfilDaSessao(sessaoCom({ perfil_gestao: '' }))).toBe('admin')
    expect(perfilDaSessao(null)).toBe('admin')
  })

  it('lê os três perfis', () => {
    expect(perfilDaSessao(sessaoCom({ perfil_gestao: 'admin' }))).toBe('admin')
    expect(perfilDaSessao(sessaoCom({ perfil_gestao: 'operador' }))).toBe('operador')
    expect(perfilDaSessao(sessaoCom({ perfil_gestao: 'produtor' }))).toBe('produtor')
  })

  it('valor desconhecido não ganha acesso de admin', () => {
    expect(perfilDaSessao(sessaoCom({ perfil_gestao: 'gerente' }))).toBe('operador')
  })
})

describe('produtorDaSessao', () => {
  it('lê o produtor ligado ao usuário', () => {
    expect(produtorDaSessao(sessaoCom({ produtor_gestao_id: 'abc' }))).toBe('abc')
    expect(produtorDaSessao(sessaoCom({}))).toBeNull()
  })
})

describe('podeVerConfiguracoes', () => {
  it('só o admin', () => {
    expect(podeVerConfiguracoes('admin')).toBe(true)
    expect(podeVerConfiguracoes('operador')).toBe(false)
    expect(podeVerConfiguracoes('produtor')).toBe(false)
  })
})
