// Banco de demonstração: só em "npm run dev" sem o .env (decisão 125 do Painel).
// Fica na memória do navegador; recarregar a página volta ao começo.
// Dados fictícios, nunca dados reais.

export function criarBancoDeDemonstracao() {
  return {
    // Sem linha = a corretora ainda não gravou as configurações dela (valem os padrões).
    configuracoes: null,
  }
}

export const bancoDeDemonstracao = criarBancoDeDemonstracao()
