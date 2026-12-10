// Datas do dia a dia, sempre como texto 'AAAA-MM-DD' (o formato do banco).

/** A data de hoje no relógio do computador de quem usa o sistema. */
export function dataDeHoje(agora = new Date()) {
  const doisDigitos = (numero) => String(numero).padStart(2, '0')
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`
}

/** Soma (ou tira, com número negativo) dias corridos de uma data. */
export function somarDias(data, dias) {
  const [ano, mes, dia] = data.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10)
}
