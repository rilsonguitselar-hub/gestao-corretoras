import { useEffect, useId, useRef, useState } from 'react'
import { guardarMenuFixado, lerMenuFixado } from '../servicos/menuPreferido.js'
import { textos } from '../textos/interface.js'

const foco = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
const botaoClaro =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-400 px-3 text-base font-semibold text-white hover:bg-slate-700 ' + foco

/** A tela tem largura de computador (1024px ou mais)? Acompanha a janela. */
function useTelaLarga() {
  const consulta = '(min-width: 1024px)'
  const [larga, setLarga] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(consulta).matches : true))
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const lista = window.matchMedia(consulta)
    const aoMudar = () => setLarga(lista.matches)
    lista.addEventListener('change', aoMudar)
    return () => lista.removeEventListener('change', aoMudar)
  }, [])
  return larga
}

/**
 * Menu lateral (decisão 190 do Painel), recolhível, com grupos e itens
 * "Em breve" (decisão G9):
 * - No computador, recolhido por padrão: fica só o botão "Mostrar o menu" no
 *   canto e uma faixa fina na borda esquerda. Ao aproximar o mouse da faixa (ou
 *   do botão), o menu aparece por cima da tela e some ao tirar o mouse. O clique
 *   no botão abre e fecha (também pelo teclado; Esc fecha).
 * - "Fixar o menu" deixa o menu sempre aberto, ao lado da tela; "Recolher o menu"
 *   volta ao recolhido. A escolha fica guardada no navegador.
 * - No celular, o menu fica no alto, fechado, com o botão "Menu".
 * @param {object} props
 * @param {Array<string | { chave: string, emBreve?: boolean } | { grupo: string, itens: Array<string | { chave: string, emBreve?: boolean }> }>} props.itens
 *   telas do menu: a chave (texto em textos.menu), um item "Em breve" (aparece, mas não abre)
 *   ou um grupo com título e as telas dele
 * @param {string} props.telaAtual
 * @param {(chave: string) => void} props.aoIr
 * @param {string|null} [props.usuario]
 * @param {(() => void)|null} [props.aoTrocarSenha]
 * @param {(() => void)|null} [props.aoSair]
 * @param {(botao: JSX.Element|null) => JSX.Element} props.children recebe o botão "Mostrar o menu" (para o topo da tela) e devolve a tela
 */
export default function MenuLateral({ itens, telaAtual, aoIr, usuario = null, aoTrocarSenha = null, aoSair = null, children }) {
  const larga = useTelaLarga()
  const [fixado, setFixado] = useState(lerMenuFixado)
  const [aberto, setAberto] = useState(false) // recolhido e aberto por cima (mouse ou botão)
  const [abertoNoCelular, setAbertoNoCelular] = useState(false)
  const fechamento = useRef(null)
  const painel = useRef(null)
  const idBase = useId()
  const recolhido = larga && !fixado

  // Esc fecha o menu aberto por cima.
  useEffect(() => {
    if (!aberto) return undefined
    const aoApertar = (evento) => {
      if (evento.key === 'Escape') {
        setAberto(false)
        document.getElementById(`${idBase}-mostrar`)?.focus()
      }
    }
    document.addEventListener('keydown', aoApertar)
    return () => document.removeEventListener('keydown', aoApertar)
  }, [aberto, idBase])

  useEffect(() => () => clearTimeout(fechamento.current), [])

  function abrirPorCima() {
    clearTimeout(fechamento.current)
    setAberto(true)
  }
  // Um pequeno atraso: o mouse pode passar da faixa para o menu sem ele piscar.
  function fecharDepois() {
    clearTimeout(fechamento.current)
    fechamento.current = setTimeout(() => setAberto(false), 250)
  }
  function mudarFixado(novo) {
    setFixado(novo)
    guardarMenuFixado(novo)
    setAberto(false)
  }
  function ir(chave) {
    aoIr(chave)
    setAberto(false)
    setAbertoNoCelular(false)
  }

  function itemDoMenu(item) {
    const { chave, emBreve = false } = typeof item === 'string' ? { chave: item } : item
    if (emBreve) {
      // Tela de uma próxima etapa: aparece para mostrar o que vem, mas não abre.
      return (
        <li key={chave}>
          <button
            type="button"
            disabled
            className="flex min-h-11 w-full cursor-not-allowed items-center justify-between gap-2 rounded-lg border-l-4 border-transparent px-3 py-2 text-left text-base font-semibold text-slate-300"
          >
            <span>{textos.menu[chave]}</span>
            <span className="shrink-0 rounded-full border border-slate-500 px-2 text-base font-medium whitespace-nowrap text-slate-300">{textos.menu.emBreve}</span>
          </button>
        </li>
      )
    }
    return (
      <li key={chave}>
        <button
          type="button"
          aria-current={telaAtual === chave ? 'page' : undefined}
          onClick={() => ir(chave)}
          className={`flex min-h-11 w-full items-center rounded-lg border-l-4 px-3 py-2 text-left text-base font-semibold ${foco} ${
            telaAtual === chave ? 'border-sky-300 bg-slate-600 text-white' : 'border-transparent text-slate-100 hover:bg-slate-700 hover:text-white'
          }`}
        >
          {textos.menu[chave]}
        </button>
      </li>
    )
  }

  const conteudoDoMenu = (
    <>
      <nav aria-label={textos.menu.lateral}>
        <ul className="flex flex-col gap-1">
          {itens.map((item) =>
            item.grupo ? (
              <li key={item.grupo} className="mt-2">
                <p id={`${idBase}-grupo-${item.grupo}`} className="px-3 pb-1 text-base font-semibold text-slate-300">
                  {textos.menu[item.grupo]}
                </p>
                <ul aria-labelledby={`${idBase}-grupo-${item.grupo}`} className="flex flex-col gap-1 border-l border-slate-600 pl-2">
                  {item.itens.map(itemDoMenu)}
                </ul>
              </li>
            ) : (
              itemDoMenu(item)
            ),
          )}
        </ul>
      </nav>
      {aoSair && (
        <div className="mt-auto flex flex-col items-stretch gap-2 border-t border-slate-600 pt-4">
          {usuario && <p className="text-base break-all text-slate-200">{usuario}</p>}
          {aoTrocarSenha && (
            <button
              type="button"
              aria-current={telaAtual === 'senha' ? 'page' : undefined}
              onClick={() => ir('senha')}
              className={`flex min-h-11 items-center rounded-lg border border-slate-400 px-3 py-2 text-left text-base font-semibold text-white hover:bg-slate-700 ${foco}`}
            >
              {textos.menu.trocarSenha}
            </button>
          )}
          <button
            type="button"
            onClick={aoSair}
            className={`flex min-h-11 items-center rounded-lg border border-slate-400 px-3 py-2 text-left text-base font-semibold text-white hover:bg-slate-700 ${foco}`}
          >
            {textos.menu.sair}
          </button>
        </div>
      )}
    </>
  )

  // Celular: no alto, fechado, com o botão "Menu".
  if (!larga) {
    return (
      <div className="flex min-h-screen flex-col">
        <aside className="flex flex-col gap-3 bg-slate-800 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xl font-semibold text-white">{textos.nomeDoApp}</p>
            <button
              type="button"
              aria-expanded={abertoNoCelular}
              aria-controls={`${idBase}-celular`}
              onClick={() => setAbertoNoCelular((atual) => !atual)}
              className={botaoClaro}
            >
              <IconeDoMenu /> <span className="ml-2">{textos.menu.abrirNoCelular}</span>
            </button>
          </div>
          {abertoNoCelular && (
            <div id={`${idBase}-celular`} className="flex flex-col gap-4 pb-2">
              {conteudoDoMenu}
            </div>
          )}
        </aside>
        {children(null)}
      </div>
    )
  }

  // Computador, menu fixado: ao lado da tela, como antes, com "Recolher o menu" no canto.
  if (!recolhido) {
    return (
      <div className="flex min-h-screen flex-row">
        <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col gap-4 overflow-y-auto bg-slate-800 px-4 py-6">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xl font-semibold text-white">{textos.nomeDoApp}</p>
            <button type="button" onClick={() => mudarFixado(false)} aria-label={textos.menu.soltar} title={textos.menu.soltar} className={botaoClaro}>
              <IconeDeRecolher />
            </button>
          </div>
          {conteudoDoMenu}
        </aside>
        {children(null)}
      </div>
    )
  }

  // Computador, menu recolhido: faixa na borda e botão no canto; o menu abre por cima.
  const botaoMostrar = (
    <button
      type="button"
      id={`${idBase}-mostrar`}
      aria-expanded={aberto}
      aria-controls={`${idBase}-painel`}
      aria-label={aberto ? textos.menu.esconder : textos.menu.mostrar}
      title={textos.menu.mostrar}
      onClick={() => (aberto ? setAberto(false) : abrirPorCima())}
      onMouseEnter={abrirPorCima}
      onMouseLeave={fecharDepois}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-400 bg-white text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      <IconeDoMenu />
    </button>
  )
  return (
    <div className="flex min-h-screen flex-row">
      {/* Faixa fina na borda esquerda: aproximar o mouse abre o menu. */}
      <div aria-hidden="true" className="fixed top-0 left-0 z-30 h-screen w-3" onMouseEnter={abrirPorCima} onMouseLeave={fecharDepois} />
      {aberto && (
        <aside
          id={`${idBase}-painel`}
          ref={painel}
          onMouseEnter={abrirPorCima}
          onMouseLeave={fecharDepois}
          className="fixed top-0 left-0 z-40 flex h-screen w-64 flex-col gap-4 overflow-y-auto bg-slate-800 px-4 py-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-xl font-semibold text-white">{textos.nomeDoApp}</p>
            <button type="button" onClick={() => mudarFixado(true)} aria-label={textos.menu.fixar} title={textos.menu.fixar} className={botaoClaro}>
              <IconeDeFixar />
            </button>
          </div>
          {conteudoDoMenu}
        </aside>
      )}
      {children(botaoMostrar)}
    </div>
  )
}

function IconeDoMenu() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
    </svg>
  )
}

function IconeDeRecolher() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconeDeFixar() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M7 3h6l-1 5 3 3H5l3-3-1-5zM10 11v6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
