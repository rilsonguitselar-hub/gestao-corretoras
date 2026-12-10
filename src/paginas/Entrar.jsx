import { useState } from 'react'
import Aviso from '../componentes/Aviso.jsx'
import Botao from '../componentes/Botao.jsx'
import TelaDeEntrada from '../componentes/TelaDeEntrada.jsx'
import { estiloDoCampo } from '../componentes/estilos.js'
import { entrar } from '../servicos/sessao.js'
import { mensagemDoErroDeEntrada, textosDeEntrada as t } from '../textos/entrar.js'

/**
 * Tela "Entrar": e-mail, senha e o botão "Entrar". "Esqueci a senha" mostra o
 * contato do suporte: na Fase 0, a troca de senha é feita pelo suporte, sem
 * envio de e-mail (decisão 132).
 * Não há cadastro: os usuários são criados pelo dono no painel do Supabase.
 */
export default function Entrar() {
  const [modo, setModo] = useState('entrar') // entrar | esqueci
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  function trocarModo(novo) {
    setModo(novo)
    setErro('')
    setSenha('')
  }

  async function aoEntrar(evento) {
    evento.preventDefault()
    if (!email.trim() || !senha) {
      setErro(t.preenchaEmailESenha)
      return
    }
    setEnviando(true)
    setErro('')
    try {
      await entrar(email, senha)
      // A sessão nova chega pelo observador da sessão e o sistema abre sozinho.
    } catch (causa) {
      setErro(mensagemDoErroDeEntrada(causa))
      setEnviando(false)
    }
  }

  if (modo === 'esqueci') {
    return (
      <TelaDeEntrada titulo={t.esqueci.titulo}>
        <p className="text-base text-slate-800">{t.esqueci.explicacao}</p>
        <p className="text-base text-slate-700">{t.esqueci.depois}</p>
        <Botao variante="principal" onClick={() => trocarModo('entrar')}>
          {t.esqueci.voltar}
        </Botao>
      </TelaDeEntrada>
    )
  }

  return (
    <TelaDeEntrada titulo={t.titulo}>
      <form onSubmit={aoEntrar} noValidate className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-base font-semibold text-slate-800">
          {t.email}
          <input
            type="email"
            name="email"
            autoComplete="username"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`${estiloDoCampo} font-normal`}
          />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold text-slate-800">
          {t.senha}
          <input
            type="password"
            name="senha"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className={`${estiloDoCampo} font-normal`}
          />
        </label>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao type="submit" variante="principal" disabled={enviando}>
          {enviando ? t.entrando : t.entrar}
        </Botao>
      </form>
      <Botao onClick={() => trocarModo('esqueci')}>{t.esqueciASenha}</Botao>
    </TelaDeEntrada>
  )
}
