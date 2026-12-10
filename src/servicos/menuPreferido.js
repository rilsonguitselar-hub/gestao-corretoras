// Menu lateral fixo ou recolhido (decisão 190 do Painel): a escolha fica no armazenamento
// do navegador (localStorage), como as outras preferências de tela. Sem ele, o
// menu começa recolhido (abre ao aproximar o mouse da borda esquerda).
const CHAVE = 'gestao-apolices:menu-fixado'

function armazenamento() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function lerMenuFixado() {
  try {
    return armazenamento()?.getItem(CHAVE) === 'sim'
  } catch {
    return false
  }
}

export function guardarMenuFixado(fixado) {
  try {
    armazenamento()?.setItem(CHAVE, fixado ? 'sim' : 'nao')
  } catch {
    // Sem armazenamento: vale só até recarregar a página.
  }
}
