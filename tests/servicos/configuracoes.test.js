import { describe, expect, it } from 'vitest'
import { criarRepositorioDemonstracao } from '../../src/servicos/configuracoes/repositorioDemonstracao.js'
import { criarRepositorioSupabase } from '../../src/servicos/configuracoes/repositorioSupabase.js'
import { criarBancoDeDemonstracao } from '../../src/servicos/demonstracao/banco.js'

/** Supabase falso: guarda o esquema, a tabela e o que foi enviado, e devolve a resposta dada. */
function supabaseFalso(resposta) {
  const chamadas = []
  const consulta = {
    select: (campos) => (chamadas.push(['select', campos]), consulta),
    limit: () => consulta,
    maybeSingle: async () => resposta,
    single: async () => resposta,
    upsert: (linha, opcoes) => (chamadas.push(['upsert', linha, opcoes]), consulta),
  }
  return {
    chamadas,
    schema: (nome) => (chamadas.push(['schema', nome]), { from: (tabela) => (chamadas.push(['from', tabela]), consulta) }),
  }
}

describe('configurações no Supabase', () => {
  it('lê do esquema gestao e converte para a tela', async () => {
    const supabase = supabaseFalso({ data: { aliquota_imposto: 0.05, modo_iss: 'abater_do_imposto' }, error: null })
    expect(await criarRepositorioSupabase(supabase).ler()).toEqual({ disponivel: true, aliquota: 0.05, modoIss: 'abater_do_imposto' })
    expect(supabase.chamadas).toContainEqual(['schema', 'gestao'])
    expect(supabase.chamadas).toContainEqual(['from', 'configuracoes'])
  })

  it('sem linha da corretora, valem os padrões', async () => {
    const supabase = supabaseFalso({ data: null, error: null })
    expect(await criarRepositorioSupabase(supabase).ler()).toEqual({ disponivel: true, aliquota: 0.06, modoIss: 'somar' })
  })

  it('sem a migração ou sem o esquema exposto, avisa em vez de quebrar', async () => {
    for (const code of ['42P01', 'PGRST205', 'PGRST106', '42501']) {
      const supabase = supabaseFalso({ data: null, error: { code, message: 'falta' } })
      const lido = await criarRepositorioSupabase(supabase).ler()
      expect(lido.disponivel).toBe(false)
    }
  })

  it('outro erro de leitura sobe para a tela', async () => {
    const supabase = supabaseFalso({ data: null, error: { code: '08006', message: 'sem conexão' } })
    await expect(criarRepositorioSupabase(supabase).ler()).rejects.toMatchObject({ code: '08006' })
  })

  it('grava sem mandar o corretora_id (o banco preenche)', async () => {
    const supabase = supabaseFalso({ data: { aliquota_imposto: 0.05, modo_iss: 'somar' }, error: null })
    expect(await criarRepositorioSupabase(supabase).gravar({ aliquota: 0.05, modoIss: 'somar' })).toEqual({ aliquota: 0.05, modoIss: 'somar' })
    const upsert = supabase.chamadas.find(([tipo]) => tipo === 'upsert')
    expect(upsert[1]).toEqual({ aliquota_imposto: 0.05, modo_iss: 'somar' })
    expect(upsert[2]).toEqual({ onConflict: 'corretora_id' })
  })

  it('gravação recusada pelo banco (perfil sem permissão) avisa como tal', async () => {
    const supabase = supabaseFalso({ data: null, error: { code: '42501', message: 'row-level security' } })
    await expect(criarRepositorioSupabase(supabase).gravar({ aliquota: 0.05, modoIss: 'somar' })).rejects.toMatchObject({ semPermissao: true })
  })
})

describe('configurações na demonstração', () => {
  it('começa nos padrões e guarda o que foi gravado', async () => {
    const repositorio = criarRepositorioDemonstracao(criarBancoDeDemonstracao())
    expect(await repositorio.ler()).toEqual({ disponivel: true, aliquota: 0.06, modoIss: 'somar' })
    await repositorio.gravar({ aliquota: 0.05, modoIss: 'abater_do_imposto' })
    expect(await repositorio.ler()).toEqual({ disponivel: true, aliquota: 0.05, modoIss: 'abater_do_imposto' })
  })
})
