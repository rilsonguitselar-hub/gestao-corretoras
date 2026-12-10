// Configurações fiscais no Supabase (tabela gestao.configuracoes, migração g0001).
// Uma linha por corretora. O banco preenche o corretora_id sozinho e o RLS deixa
// cada corretora ver só a dela e só o admin gravar (decisões G3 e G5).
// Sem a migração (ou sem o esquema exposto), `disponivel` fica falso e a tela avisa.
import { CONFIGURACOES_PADRAO } from '../../regras/configuracoes.js'
import { conferir } from '../buscarTudo.js'
import { doModulo, faltaNoBanco, semPermissao } from '../gestao.js'

const CAMPOS = 'aliquota_imposto, modo_iss'
const daLinha = (linha) => ({ aliquota: Number(linha.aliquota_imposto), modoIss: linha.modo_iss })

export function criarRepositorioSupabase(supabase) {
  return {
    demonstracao: false,

    /** @returns {Promise<{ disponivel: boolean, aliquota: number, modoIss: string }>} */
    async ler() {
      const { data, error } = await doModulo(supabase).from('configuracoes').select(CAMPOS).limit(1).maybeSingle()
      if (faltaNoBanco(error)) {
        console.warn('Banco sem a migração g0001 do módulo (ou sem o esquema gestao exposto):', error.code)
        return { disponivel: false, ...CONFIGURACOES_PADRAO }
      }
      const linha = conferir({ data, error })
      return { disponivel: true, ...(linha ? daLinha(linha) : CONFIGURACOES_PADRAO) }
    },

    /**
     * Grava as duas configurações (cria a linha na primeira vez).
     * @returns {Promise<{ aliquota: number, modoIss: string }>} o que ficou gravado
     * @throws {Error & { semPermissao?: boolean }}
     */
    async gravar({ aliquota, modoIss }) {
      const { data, error } = await doModulo(supabase)
        .from('configuracoes')
        .upsert({ aliquota_imposto: aliquota, modo_iss: modoIss }, { onConflict: 'corretora_id' })
        .select(CAMPOS)
        .single()
      if (semPermissao(error)) throw Object.assign(new Error('Sem permissão para gravar as configurações'), { semPermissao: true, causa: error })
      return daLinha(conferir({ data, error }))
    },
  }
}
