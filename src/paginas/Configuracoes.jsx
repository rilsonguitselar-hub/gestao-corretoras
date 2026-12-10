import { useEffect, useId, useState } from 'react'
import Aviso from '../componentes/Aviso.jsx'
import Botao from '../componentes/Botao.jsx'
import { estiloDoCampo } from '../componentes/estilos.js'
import { MODOS_ISS, lerPercentual, mesmasConfiguracoes, mostrarPercentual } from '../regras/configuracoes.js'
import { textosConfiguracoes as t } from '../textos/configuracoes.js'

/**
 * Configurações > Impostos (decisão G5), só para o admin (o banco também barra os outros).
 * Sem botão "Salvar": a alíquota grava ao sair do campo (ou com Enter) e o modo do
 * ISS grava ao escolher. Depois de gravar, "Desfazer" volta ao que era antes.
 * @param {{ repositorio: { ler: () => Promise<object>, gravar: (c: object) => Promise<object> } }} props
 */
export default function Configuracoes({ repositorio }) {
  const id = useId()
  const [carga, setCarga] = useState({ estado: 'carregando' }) // carregando | pronto | erro
  const [gravadas, setGravadas] = useState(null) // { aliquota, modoIss } como estão no banco
  const [textoAliquota, setTextoAliquota] = useState('')
  const [erroAliquota, setErroAliquota] = useState(null)
  const [gravando, setGravando] = useState(false)
  const [resultado, setResultado] = useState(null) // { tipo: 'gravado', anterior } | { tipo: 'desfeito' } | { tipo: 'erro', mensagem }

  useEffect(() => {
    let ativo = true
    repositorio
      .ler()
      .then(({ disponivel, aliquota, modoIss }) => {
        if (!ativo) return
        setCarga({ estado: 'pronto', disponivel })
        setGravadas({ aliquota, modoIss })
        setTextoAliquota(mostrarPercentual(aliquota))
      })
      .catch((causa) => {
        console.error(causa)
        if (ativo) setCarga({ estado: 'erro' })
      })
    return () => {
      ativo = false
    }
  }, [repositorio])

  async function gravar(novas, { desfazendo = false } = {}) {
    if (mesmasConfiguracoes(novas, gravadas)) return
    const anterior = gravadas
    setGravando(true)
    setResultado(null)
    try {
      const salvas = await repositorio.gravar(novas)
      setGravadas(salvas)
      setTextoAliquota(mostrarPercentual(salvas.aliquota))
      setErroAliquota(null)
      setResultado(desfazendo ? { tipo: 'desfeito' } : { tipo: 'gravado', anterior })
    } catch (causa) {
      console.error(causa)
      setResultado({ tipo: 'erro', mensagem: causa?.semPermissao ? t.semPermissao : t.erroAoGravar })
      // A tela volta a mostrar o que está gravado de verdade.
      setTextoAliquota(mostrarPercentual(anterior.aliquota))
    } finally {
      setGravando(false)
    }
  }

  function gravarAliquota() {
    const lida = lerPercentual(textoAliquota)
    if (lida.erro) {
      setErroAliquota(t.errosAliquota[lida.erro])
      return
    }
    setErroAliquota(null)
    gravar({ ...gravadas, aliquota: lida.valor })
  }

  if (carga.estado === 'carregando') {
    return <p role="status" className="text-base text-slate-700">{t.carregando}</p>
  }
  if (carga.estado === 'erro') {
    return <Aviso tipo="erro">{t.erroAoCarregar}</Aviso>
  }

  const bloqueado = !carga.disponivel || gravando
  const idAliquota = `${id}-aliquota`

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold text-slate-900">{t.titulo}</h1>
      {!carga.disponivel && <Aviso tipo="atencao">{t.semMigracao}</Aviso>}

      <div className="flex flex-col gap-5 rounded-xl border border-slate-300 bg-white p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-slate-900">{t.impostos}</h2>
          <p className="text-base text-slate-700">{t.explicacao}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={idAliquota} className="text-base font-semibold text-slate-900">
            {t.aliquota}
          </label>
          <p id={`${idAliquota}-dica`} className="text-base text-slate-700">
            {t.dicaAliquota}
          </p>
          <div className="flex items-center gap-2">
            <input
              id={idAliquota}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={textoAliquota}
              disabled={bloqueado}
              onChange={(evento) => setTextoAliquota(evento.target.value)}
              onBlur={gravarAliquota}
              onKeyDown={(evento) => {
                if (evento.key === 'Enter') {
                  evento.preventDefault()
                  gravarAliquota()
                }
              }}
              aria-invalid={erroAliquota ? true : undefined}
              aria-describedby={`${idAliquota}-dica${erroAliquota ? ` ${idAliquota}-erro` : ''}`}
              className={`${estiloDoCampo} max-w-32`}
            />
            <span className="text-base font-semibold text-slate-900" aria-hidden="true">
              {t.sufixo}
            </span>
          </div>
          {erroAliquota && (
            <p id={`${idAliquota}-erro`} role="alert" className="text-base font-medium text-red-800">
              {erroAliquota}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-3" disabled={bloqueado} aria-describedby={`${id}-dica-iss`}>
          <legend className="text-base font-semibold text-slate-900">{t.modoIss}</legend>
          <p id={`${id}-dica-iss`} className="text-base text-slate-700">
            {t.dicaModoIss}
          </p>
          {MODOS_ISS.map((modo) => (
            <label
              key={modo}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-slate-300 p-3 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50"
            >
              <input
                type="radio"
                name={`${id}-modo-iss`}
                value={modo}
                checked={gravadas.modoIss === modo}
                onChange={() => gravar({ ...gravadas, modoIss: modo })}
                className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
              />
              <span className="flex flex-col">
                <span className="text-base font-semibold text-slate-900">{t.modos[modo].rotulo}</span>
                <span className="text-base text-slate-700">{t.modos[modo].explicacao}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      {gravando && <p role="status" className="text-base text-slate-700">{t.gravando}</p>}
      {resultado?.tipo === 'gravado' && (
        <Aviso tipo="sucesso">
          <span className="flex flex-wrap items-center gap-3">
            <span>{t.gravado}</span>
            <Botao onClick={() => gravar(resultado.anterior, { desfazendo: true })}>{t.desfazer}</Botao>
          </span>
        </Aviso>
      )}
      {resultado?.tipo === 'desfeito' && <Aviso tipo="sucesso">{t.desfeito}</Aviso>}
      {resultado?.tipo === 'erro' && <Aviso tipo="erro">{resultado.mensagem}</Aviso>}
    </section>
  )
}
