// Configurações fiscais no banco de demonstração (na memória).
import { CONFIGURACOES_PADRAO } from '../../regras/configuracoes.js'

export function criarRepositorioDemonstracao(banco) {
  return {
    demonstracao: true,

    async ler() {
      return { disponivel: true, ...(banco.configuracoes ?? CONFIGURACOES_PADRAO) }
    },

    async gravar({ aliquota, modoIss }) {
      banco.configuracoes = { aliquota, modoIss }
      return { ...banco.configuracoes }
    },
  }
}
