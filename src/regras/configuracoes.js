// Configurações fiscais da corretora (decisão G5, tabela gestao.configuracoes da g0001).
// Funções puras, com testes em tests/regras/configuracoes.test.js.
//
// No banco, percentual é fração com até 4 casas (0.0600 = 6%), como o motor de
// cálculo (src/regras/comissao.js) espera. Na tela, é número de 0 a 100 com até
// 2 casas e vírgula ("6", "5,5").

/** Iguais aos padrões da g0001: valem enquanto a corretora não grava os dela. */
export const ALIQUOTA_PADRAO = 0.06
export const MODO_ISS_PADRAO = 'somar'
export const MODOS_ISS = ['somar', 'abater_do_imposto']

export const CONFIGURACOES_PADRAO = Object.freeze({ aliquota: ALIQUOTA_PADRAO, modoIss: MODO_ISS_PADRAO })

/**
 * Lê o percentual digitado na tela.
 * Aceita "6", "6%", "5,5", "5.5" e espaços; de 0 a 100, com até 2 casas.
 * @param {string} texto
 * @returns {{ valor: number } | { erro: 'vazio' | 'invalido' | 'fora_da_faixa' | 'casas' }}
 *   valor em fração (5,5% → 0.055)
 */
export function lerPercentual(texto) {
  const limpo = String(texto ?? '').replace(/\s+/g, '').replace(/%$/, '')
  if (limpo === '') return { erro: 'vazio' }
  if (!/^\d+([.,]\d+)?$/.test(limpo)) return { erro: 'invalido' }
  const [inteiro, decimais = ''] = limpo.split(/[.,]/)
  if (decimais.length > 2) return { erro: 'casas' }
  // Conta em centésimos de ponto percentual para não errar no ponto flutuante.
  const centesimos = Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'))
  if (centesimos > 10000) return { erro: 'fora_da_faixa' }
  return { valor: centesimos / 10000 }
}

/**
 * Mostra a fração como percentual da tela: 0.06 → "6", 0.055 → "5,5", 0.0525 → "5,25".
 * @param {number} fracao
 */
export function mostrarPercentual(fracao) {
  const centesimos = Math.round(Number(fracao) * 10000)
  const inteiro = Math.trunc(centesimos / 100)
  const decimais = String(centesimos % 100).padStart(2, '0').replace(/0+$/, '')
  return decimais ? `${inteiro},${decimais}` : String(inteiro)
}

/** As duas configurações são iguais? (para não gravar o que não mudou) */
export function mesmasConfiguracoes(a, b) {
  return Math.round(a.aliquota * 10000) === Math.round(b.aliquota * 10000) && a.modoIss === b.modoIss
}
