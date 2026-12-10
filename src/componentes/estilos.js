// Estilos compartilhados. Todo alvo de clique tem pelo menos 44px de altura
// (min-h-11), texto de 16px e contraste AA.

const base =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2 text-base font-semibold ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

export const estiloDoBotao = {
  principal: `${base} bg-blue-700 text-white hover:bg-blue-800`,
  secundario: `${base} border border-slate-400 bg-white text-slate-800 hover:bg-slate-100`,
}

// Marca de campo obrigatório ("(obrigatório)", "(telefone ou e-mail)"): sempre em
// vermelho, para destacar o que precisa ser preenchido (decisão 158). Contraste AA.
export const estiloDaMarcaObrigatoria = 'font-medium text-red-800'

export const estiloDoCampo =
  'min-h-11 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'
