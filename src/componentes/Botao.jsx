import { estiloDoBotao } from './estilos.js'

/**
 * Botão do sistema. Use variante "principal" uma única vez por tela.
 */
export default function Botao({ variante = 'secundario', className = '', ...resto }) {
  return <button type="button" className={`${estiloDoBotao[variante]} ${className}`} {...resto} />
}
