// Login por e-mail e senha no Supabase, igual ao do Painel (decisão 123 do Painel).
// Os usuários são os mesmos do Painel (o banco é o mesmo); a sessão é deste site.
// Não há cadastro pelo app: o dono cria cada usuário no painel do Supabase e o
// liga a uma corretora pelo app_metadata (supabase/admin/cadastrar-corretora-e-usuario.sql).
// Na Fase 0, a senha esquecida é trocada pelo suporte: o dono define uma senha
// provisória e marca app_metadata.trocar_senha (supabase/admin/senha-provisoria.sql);
// no primeiro acesso, o sistema pede a senha nova (decisão 132).
import { conferir } from './buscarTudo.js'
import { supabase } from './supabase.js'

/** Corretora ligada ao usuário (app_metadata.corretora_id), ou nulo quando o acesso ainda não foi liberado. */
export function corretoraDoUsuario(sessao) {
  return sessao?.user?.app_metadata?.corretora_id || null
}

/** O dono marcou que o usuário entrou com senha provisória e precisa criar a dele (app_metadata.trocar_senha). */
export function precisaTrocarSenha(sessao) {
  return sessao?.user?.app_metadata?.trocar_senha === true
}

/**
 * Avisa a cada mudança de sessão: ao abrir a página, ao entrar, ao sair e ao
 * renovar o acesso.
 * @param {(sessao: object | null) => void} aoMudar
 * @returns {() => void} função para parar de ouvir
 */
export function observarSessao(aoMudar) {
  // Nada de chamar o Supabase aqui dentro: só repassa o que chegou.
  const { data } = supabase.auth.onAuthStateChange((_evento, sessao) => {
    aoMudar(sessao)
  })
  return () => data.subscription.unsubscribe()
}

export async function entrar(email, senha) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
  if (error) throw error
}

/** Sai só neste navegador; quem estiver conectado em outro computador continua. */
export async function sair() {
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}

/**
 * Grava a senha nova e tira a marca de senha provisória (decisão 132).
 * O app_metadata só muda no servidor: a função marcar_senha_trocada (migração
 * 0012) apaga a marca do próprio usuário. Depois, a sessão é renovada para o
 * acesso no navegador já vir sem a marca.
 */
export async function trocarSenha(senha) {
  const { error } = await supabase.auth.updateUser({ password: senha })
  if (error) throw error
  const marca = await supabase.rpc('marcar_senha_trocada')
  if (marca.error) throw marca.error
  const renovada = await supabase.auth.refreshSession()
  if (renovada.error) throw renovada.error
}

/** Nome da corretora do usuário conectado. O RLS só devolve a dele; nulo se ela não existir. */
export async function buscarCorretora() {
  const linha = conferir(await supabase.from('corretoras').select('nome').limit(1).maybeSingle())
  return linha?.nome ?? null
}
