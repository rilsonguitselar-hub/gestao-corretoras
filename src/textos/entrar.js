// Textos das telas de entrada no sistema: login, troca de senha, acesso não
// liberado e erro de configuração da publicação.
import { CONTATO_DO_SUPORTE } from './suporte.js'

export const textosDeEntrada = {
  titulo: 'Entrar',
  email: 'E-mail',
  senha: 'Senha',
  entrar: 'Entrar',
  entrando: 'Entrando...',
  esqueciASenha: 'Esqueci a senha',
  preenchaEmailESenha: 'Preencha o e-mail e a senha.',

  // Na Fase 0, quem esqueceu a senha fala com o suporte; não há envio de e-mail (decisão 132).
  esqueci: {
    titulo: 'Esqueci a senha',
    explicacao: `Para trocar sua senha, fale com o suporte: ${CONTATO_DO_SUPORTE}`,
    depois: 'O suporte define uma senha provisória. No primeiro acesso com ela, o sistema pede para você criar a sua senha.',
    voltar: 'Voltar para Entrar',
  },

  // Tela "Trocar minha senha": no primeiro acesso com senha provisória e pelo menu (decisão 132).
  trocarSenha: {
    titulo: 'Trocar minha senha',
    explicacaoObrigatoria: 'Você entrou com uma senha provisória. Crie a sua senha para continuar.',
    explicacao: 'Escolha a senha que você vai usar daqui para a frente.',
    senha: 'Senha nova',
    repetir: 'Repita a senha nova',
    gravar: 'Gravar a senha nova',
    gravando: 'Gravando...',
    preencha: 'Digite a senha nova nos dois campos.',
    diferentes: 'As duas senhas não são iguais. Digite de novo.',
    gravada: 'Pronto, sua senha foi trocada. Use a senha nova da próxima vez que entrar.',
    voltar: 'Voltar para o início',
  },

  semAcesso: 'Seu acesso ainda não foi liberado. Fale com o suporte.',
  erroAoCarregarCorretora: 'Não foi possível carregar os dados da corretora. Recarregue a página para tentar de novo.',
  carregando: 'Carregando...',
  sair: 'Sair',
  conectadoComo: (email) => `Conectado como ${email}`,

  semConfiguracao: {
    titulo: 'O sistema ainda não foi configurado',
    explicacao: 'Esta versão foi publicada sem o endereço do banco de dados, então não dá para entrar. Fale com o suporte.',
    detalhe:
      'Para o suporte: preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis do Cloudflare Pages e publique de novo.',
  },
}

const ERROS_POR_CODIGO = {
  invalid_credentials: 'E-mail ou senha incorretos. Confira e tente de novo.',
  email_not_confirmed: 'Este e-mail ainda não foi confirmado. Fale com o suporte.',
  user_banned: 'Seu acesso está bloqueado. Fale com o suporte.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  over_email_send_rate_limit: 'Muitos e-mails enviados em pouco tempo. Espere alguns minutos e tente de novo.',
  weak_password: 'Essa senha é fraca demais. Use uma senha mais longa, misturando letras e números.',
  same_password: 'A senha nova precisa ser diferente da senha atual.',
}

const ERRO_DE_CONEXAO = 'Não foi possível falar com o servidor. Confira a internet e tente de novo.'
const ERRO_GENERICO = 'Algo deu errado. Tente de novo em alguns minutos; se continuar, fale com o suporte.'

/**
 * Traduz o erro que o login do Supabase devolve para uma frase do dia a dia.
 * @param {{ code?: string, status?: number, name?: string, message?: string } | null | undefined} erro
 */
export function mensagemDoErroDeEntrada(erro) {
  if (!erro) return ERRO_GENERICO
  if (erro.code && ERROS_POR_CODIGO[erro.code]) return ERROS_POR_CODIGO[erro.code]
  // Versões antigas do servidor não mandam o código, só o texto em inglês.
  if (/invalid login credentials/i.test(erro.message ?? '')) return ERROS_POR_CODIGO.invalid_credentials
  if (erro.status === 429) return ERROS_POR_CODIGO.over_request_rate_limit
  if (erro.name === 'AuthRetryableFetchError' || erro.name === 'TypeError' || erro.status === 0) return ERRO_DE_CONEXAO
  return ERRO_GENERICO
}
