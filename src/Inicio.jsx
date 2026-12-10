import { useEffect, useState } from 'react'
import App from './App.jsx'
import Aviso from './componentes/Aviso.jsx'
import Botao from './componentes/Botao.jsx'
import TelaDeEntrada from './componentes/TelaDeEntrada.jsx'
import Entrar from './paginas/Entrar.jsx'
import TrocarSenha from './paginas/TrocarSenha.jsx'
import { buscarCorretora, corretoraDoUsuario, observarSessao, precisaTrocarSenha, sair, trocarSenha } from './servicos/sessao.js'
import { perfilDaSessao } from './servicos/perfil.js'
import { modoDoApp } from './servicos/supabase.js'
import { textosDeEntrada as t } from './textos/entrar.js'

/**
 * Porta de entrada do sistema, igual à do Painel (decisões 123 e 125 do Painel):
 * - publicação sem a configuração do Supabase: erro de configuração;
 * - desenvolvimento sem o .env: modo de demonstração, sem login;
 * - com o Supabase: login e, depois, o sistema da corretora do usuário.
 */
export default function Inicio() {
  if (modoDoApp === 'sem_configuracao') return <SemConfiguracao />
  if (modoDoApp === 'demonstracao') return <App />
  return <ComLogin />
}

function SemConfiguracao() {
  return (
    <TelaDeEntrada titulo={t.semConfiguracao.titulo}>
      <Aviso tipo="erro">{t.semConfiguracao.explicacao}</Aviso>
      <p className="text-base text-slate-700">{t.semConfiguracao.detalhe}</p>
    </TelaDeEntrada>
  )
}

function sairDoSistema() {
  sair().catch((causa) => console.error(causa))
}

function ComLogin() {
  // undefined = ainda conferindo se há alguém conectado neste navegador.
  const [sessao, setSessao] = useState(undefined)
  const [corretora, setCorretora] = useState(null) // { chave, nome, erro }

  useEffect(() => observarSessao(setSessao), [])

  const usuarioId = sessao?.user?.id ?? null
  const corretoraId = corretoraDoUsuario(sessao)
  const chave = usuarioId && corretoraId ? `${usuarioId}:${corretoraId}` : null

  useEffect(() => {
    if (!chave) return undefined
    let ativo = true
    buscarCorretora()
      .then((nome) => ativo && setCorretora({ chave, nome }))
      .catch((causa) => {
        console.error(causa)
        if (ativo) setCorretora({ chave, erro: true })
      })
    return () => {
      ativo = false
    }
  }, [chave])

  if (sessao === undefined) return <Carregando />
  if (!sessao) return <Entrar />
  // Senha provisória dada pelo suporte: primeiro cria a senha nova (decisão 132 do Painel).
  // Depois de gravar, a sessão renovada vem sem a marca e o sistema abre.
  if (precisaTrocarSenha(sessao)) return <TrocarSenha obrigatoria gravar={trocarSenha} aoSair={sairDoSistema} />
  if (!chave) return <SemAcesso email={sessao.user.email} />
  if (corretora?.chave !== chave) return <Carregando />
  if (corretora.erro) return <SemAcesso email={sessao.user.email} mensagem={t.erroAoCarregarCorretora} />
  // Ligado a uma corretora que não existe (ou que o RLS não deixa ver): mesmo caso do acesso não liberado.
  if (!corretora.nome) return <SemAcesso email={sessao.user.email} />

  // Perfil do módulo (decisão G3): sem a chave no app_metadata, admin.
  return (
    <App
      key={chave}
      corretora={corretora.nome}
      usuario={sessao.user.email}
      perfil={perfilDaSessao(sessao)}
      aoSair={sairDoSistema}
      aoTrocarSenha={trocarSenha}
    />
  )
}

function Carregando() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <p role="status" className="text-base text-slate-700">
        {t.carregando}
      </p>
    </div>
  )
}

function SemAcesso({ email, mensagem = t.semAcesso }) {
  return (
    <TelaDeEntrada titulo={t.titulo}>
      <Aviso tipo="atencao">{mensagem}</Aviso>
      {email && <p className="text-base text-slate-700">{t.conectadoComo(email)}</p>}
      <Botao variante="principal" onClick={sairDoSistema}>
        {t.sair}
      </Botao>
    </TelaDeEntrada>
  )
}
