// Perfil do usuário no módulo (decisão G3).
//
// Vem de app_metadata.perfil_gestao, gravado pelo dono no Supabase. Sem a chave,
// o usuário é "admin" (acesso total), para que quem já usa o Painel continue
// como está. É a mesma regra da função gestao.perfil_atual() da migração g0001:
// o banco confere de verdade (RLS); aqui só se decide o que a tela mostra.

export const PERFIS = ['admin', 'operador', 'produtor']

/**
 * @param {object | null | undefined} sessao sessão do Supabase Auth
 * @returns {'admin' | 'operador' | 'produtor'}
 */
export function perfilDaSessao(sessao) {
  const perfil = sessao?.user?.app_metadata?.perfil_gestao
  if (!perfil) return 'admin'
  // Valor desconhecido (erro de digitação no app_metadata): gestao.perfil_atual()
  // devolve o próprio valor, e o banco não deixa gravar configurações nem negócios.
  // A tela trata como operador, para não mostrar o que o banco vai recusar.
  return PERFIS.includes(perfil) ? perfil : 'operador'
}

/** Produtor ligado ao usuário (app_metadata.produtor_gestao_id), só para o perfil produtor. */
export function produtorDaSessao(sessao) {
  return sessao?.user?.app_metadata?.produtor_gestao_id || null
}

/** Só o admin vê e altera Configurações (o banco também barra os outros). */
export function podeVerConfiguracoes(perfil) {
  return perfil === 'admin'
}
