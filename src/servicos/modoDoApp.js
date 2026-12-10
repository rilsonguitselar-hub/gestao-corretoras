// Em que modo o app roda (decisão 125).
//
// - "supabase": o .env (ou as variáveis do Cloudflare Pages) tem o endereço e a
//   chave pública do Supabase. O app pede login e lê e grava no banco.
// - "demonstracao": só no computador de quem desenvolve (npm run dev), sem a
//   configuração do Supabase. Dados fictícios, na memória do navegador.
// - "sem_configuracao": versão de publicação (npm run build) sem a configuração
//   do Supabase. Mostra um erro em vez de cair na demonstração, para ninguém
//   trabalhar achando que está gravando.

/**
 * Endereço do projeto Supabase como o cliente espera: só "https://<projeto>.supabase.co".
 * Tira o final "/rest/v1/" (que vem junto quando se copia o endereço da API
 * pelo painel), as barras do fim e os espaços.
 * @param {string | undefined} endereco
 */
export function limparEnderecoDoSupabase(endereco) {
  return (endereco ?? '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth)\/v1$/i, '')
    .replace(/\/+$/, '')
}

/**
 * @param {{ configurado: boolean, producao: boolean }} ambiente
 * @returns {'supabase' | 'demonstracao' | 'sem_configuracao'}
 */
export function escolherModo({ configurado, producao }) {
  if (configurado) return 'supabase'
  return producao ? 'sem_configuracao' : 'demonstracao'
}
