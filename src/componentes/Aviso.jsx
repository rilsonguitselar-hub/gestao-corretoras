const estilos = {
  erro: 'border-red-700 bg-red-50 text-red-900',
  atencao: 'border-amber-600 bg-amber-50 text-amber-950',
  sucesso: 'border-green-700 bg-green-50 text-green-950',
  info: 'border-slate-400 bg-white text-slate-800',
}

/**
 * Mensagem em destaque. Erros são anunciados na hora por leitores de tela.
 */
export default function Aviso({ tipo = 'info', children }) {
  return (
    <div
      role={tipo === 'erro' ? 'alert' : 'status'}
      className={`rounded-lg border-l-4 px-4 py-3 text-base ${estilos[tipo]}`}
    >
      {children}
    </div>
  )
}
