// Tabelas do módulo ficam no esquema "gestao" do banco do Painel (decisão G2).
// Todo acesso a elas passa por aqui, para o nome do esquema morar num lugar só.
// As tabelas do Painel (esquema public) continuam em supabase.from(...).

export const ESQUEMA_DO_MODULO = 'gestao'

/** Cliente do Supabase apontado para o esquema do módulo: doModulo(supabase).from('configuracoes'). */
export function doModulo(supabase) {
  return supabase.schema(ESQUEMA_DO_MODULO)
}

/**
 * O banco ainda não tem a tabela, o esquema não foi exposto na API ou falta o acesso
 * (migração do módulo não aplicada). A tela avisa em vez de quebrar.
 * - 42P01 / PGRST205: tabela não existe;
 * - PGRST106: esquema "gestao" fora de Project Settings > API > Exposed schemas;
 * - 42501 (só na leitura): sem "grant" na tabela ou no esquema.
 */
export function faltaNoBanco(erro) {
  return Boolean(erro) && ['42P01', 'PGRST205', 'PGRST106', '42501'].includes(erro.code)
}

/** Gravação recusada pelo RLS (perfil sem permissão). */
export function semPermissao(erro) {
  return Boolean(erro) && erro.code === '42501'
}
