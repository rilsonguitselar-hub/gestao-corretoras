import { useState } from 'react'
import Aviso from '../componentes/Aviso.jsx'
import Botao from '../componentes/Botao.jsx'
import TelaDeEntrada from '../componentes/TelaDeEntrada.jsx'
import { estiloDoCampo } from '../componentes/estilos.js'
import { mensagemDoErroDeEntrada, textosDeEntrada } from '../textos/entrar.js'

const t = textosDeEntrada.trocarSenha

/**
 * Tela "Trocar minha senha": a senha nova duas vezes (decisão 132).
 * - obrigatoria: aberta sozinha no primeiro acesso com senha provisória
 *   (app_metadata.trocar_senha). Ocupa a tela toda; depois de gravar, o
 *   sistema abre normalmente.
 * - pelo menu: aparece dentro do sistema, com "Voltar para a fila do dia".
 * @param {{gravar: (senha: string) => Promise<void>, obrigatoria?: boolean, aoVoltar?: () => void, aoSair?: () => void}} props
 */
export default function TrocarSenha({ gravar, obrigatoria = false, aoVoltar, aoSair }) {
  const [senha, setSenha] = useState('')
  const [repetida, setRepetida] = useState('')
  const [gravando, setGravando] = useState(false)
  const [erro, setErro] = useState('')
  const [gravada, setGravada] = useState(false)

  async function aoGravar(evento) {
    evento.preventDefault()
    if (!senha || !repetida) return setErro(t.preencha)
    if (senha !== repetida) return setErro(t.diferentes)
    setGravando(true)
    setErro('')
    setGravada(false)
    try {
      await gravar(senha)
      setSenha('')
      setRepetida('')
      setGravada(true)
    } catch (causa) {
      setErro(mensagemDoErroDeEntrada(causa))
    } finally {
      setGravando(false)
    }
  }

  const campo = (rotulo, valor, mudar) => (
    <label className="flex flex-col gap-1 text-base font-semibold text-slate-800">
      {rotulo}
      <input
        type="password"
        autoComplete="new-password"
        value={valor}
        onChange={(e) => mudar(e.target.value)}
        className={`${estiloDoCampo} font-normal`}
      />
    </label>
  )

  const formulario = (
    <>
      <p className="text-base text-slate-700">{obrigatoria ? t.explicacaoObrigatoria : t.explicacao}</p>
      <form onSubmit={aoGravar} noValidate className="flex flex-col gap-4">
        {campo(t.senha, senha, setSenha)}
        {campo(t.repetir, repetida, setRepetida)}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {gravada && <Aviso tipo="sucesso">{t.gravada}</Aviso>}
        <Botao type="submit" variante="principal" disabled={gravando}>
          {gravando ? t.gravando : t.gravar}
        </Botao>
      </form>
    </>
  )

  if (obrigatoria) {
    return (
      <TelaDeEntrada titulo={t.titulo}>
        {formulario}
        {aoSair && <Botao onClick={aoSair}>{textosDeEntrada.sair}</Botao>}
      </TelaDeEntrada>
    )
  }

  return (
    <section className="flex max-w-md flex-col gap-5">
      <h1 className="text-2xl font-semibold text-slate-900">{t.titulo}</h1>
      {formulario}
      {aoVoltar && <Botao onClick={aoVoltar}>{t.voltar}</Botao>}
    </section>
  )
}
