// Ajudas para ler do Supabase, usadas pelos repositórios de cada tela.

const LINHAS_POR_BUSCA = 1000

/** Devolve os dados da resposta do Supabase, ou lança o erro que veio nela. */
export function conferir({ data, error }) {
  if (error) throw error
  return data
}

/**
 * O Supabase devolve no máximo 1000 linhas por vez; busca em partes até acabar.
 * @param {() => object} montarConsulta função que monta a consulta do zero a cada parte
 */
export async function buscarTudo(montarConsulta) {
  const linhas = []
  for (let inicio = 0; ; inicio += LINHAS_POR_BUSCA) {
    const parte = conferir(await montarConsulta().order('id').range(inicio, inicio + LINHAS_POR_BUSCA - 1))
    linhas.push(...parte)
    if (parte.length < LINHAS_POR_BUSCA) return linhas
  }
}
