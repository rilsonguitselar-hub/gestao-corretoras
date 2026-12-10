// Motor de cálculo de comissão — fonte da verdade: docs/regras-de-negocio.md
// Função pura (padrão src/regras/ do Painel), com testes em tests/regras/comissao.test.js.
// Função pura. Valores monetários entram e saem em CENTAVOS (inteiros).
// Percentuais entram como fração com até 4 casas (0.1 = 10%).

// Percentual em "pontos-base de 4 casas" (0.1 -> 1000) para evitar ponto flutuante.
const PCT_ESCALA = 10_000;
const paraEscala = (pct) => {
  if (pct < 0 || pct > 1) throw new Error(`Percentual fora de 0..1: ${pct}`);
  return BigInt(Math.round(pct * PCT_ESCALA));
};

// Arredonda (meio para cima) um valor guardado como centavos × fator para centavos.
const arredondar = (valor, fator) => {
  const negativo = valor < 0n;
  const abs = negativo ? -valor : valor;
  const r = (abs * 2n + fator) / (fator * 2n);
  return Number(negativo ? -r : r);
};

/**
 * Calcula a comissão em precisão total e arredonda só os resultados finais.
 * Unidade interna: centavos × 10^8 (duas multiplicações por percentual de 4 casas).
 *
 * @param {object} e
 * @param {number} e.premioLiquidoCentavos  inteiro (R$ 1.414,60 -> 141460)
 * @param {number} e.pctComissao            fração (0.1 = 10%)
 * @param {number} e.pctIssRetido
 * @param {number} e.aliquotaCorretora
 * @param {number} e.pctProdutor
 * @param {'somar'|'abater_do_imposto'} [e.modoIss='somar']
 * @returns {{comissaoBruta:number, issRetido:number, comissaoLiquida:number,
 *   impostoCorretora:number, comissaoAposImpostos:number, totalImpostos:number,
 *   comissaoProdutor:number, comissaoCorretora:number}} valores em centavos
 */
export function calcularComissao(e) {
  if (!Number.isInteger(e.premioLiquidoCentavos)) {
    throw new Error('premioLiquidoCentavos deve ser inteiro');
  }
  const modo = e.modoIss ?? 'somar';
  const F = BigInt(PCT_ESCALA) * BigInt(PCT_ESCALA); // fator da unidade interna
  const premio = BigInt(e.premioLiquidoCentavos) * F;

  const pCom = paraEscala(e.pctComissao);
  const pIss = paraEscala(e.pctIssRetido);
  const pImp = paraEscala(e.aliquotaCorretora);
  const pProd = paraEscala(e.pctProdutor);
  const S = BigInt(PCT_ESCALA);

  const bruta = (premio * pCom) / S;
  const iss = (bruta * pIss) / S;
  const liquida = bruta - iss;
  let imposto = (bruta * pImp) / S; // sobre a comissão BRUTA
  if (modo === 'abater_do_imposto') {
    imposto = imposto > iss ? imposto - iss : 0n;
  }
  const aposImpostos = liquida - imposto;
  const totalImpostos = iss + imposto;
  const produtor = (aposImpostos * pProd) / S; // repasse sobre o valor já sem impostos
  const corretora = aposImpostos - produtor;

  return {
    comissaoBruta: arredondar(bruta, F),
    issRetido: arredondar(iss, F),
    comissaoLiquida: arredondar(liquida, F),
    impostoCorretora: arredondar(imposto, F),
    comissaoAposImpostos: arredondar(aposImpostos, F),
    totalImpostos: arredondar(totalImpostos, F),
    comissaoProdutor: arredondar(produtor, F),
    comissaoCorretora: arredondar(corretora, F),
  };
}

/** Divide um total em parcelas; a diferença de centavos vai na 1ª parcela. */
export function dividirEmParcelas(totalCentavos, qtd) {
  if (!Number.isInteger(totalCentavos) || !Number.isInteger(qtd) || qtd < 1) {
    throw new Error('Valores inválidos para dividir em parcelas');
  }
  const base = Math.floor(totalCentavos / qtd);
  const resto = totalCentavos - base * qtd;
  return Array.from({ length: qtd }, (_, i) => (i === 0 ? base + resto : base));
}

/** Converte reais (até 2 casas) em centavos inteiros: 1414.6 -> 141460. */
export function paraCentavos(reais) {
  return Math.round(Number(reais) * 100);
}
