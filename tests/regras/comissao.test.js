// Casos de referência de docs/regras-de-negocio.md (seção 7). Precisam passar sempre.
import { describe, expect, it } from 'vitest';
import { calcularComissao, dividirEmParcelas } from '../../src/regras/comissao.js';

describe('calcularComissao — casos da planilha', () => {
  it('Caso A: linha da Produção (Auto, Porto)', () => {
    expect(calcularComissao({
      premioLiquidoCentavos: 141460, pctComissao: 0.10, pctIssRetido: 0,
      aliquotaCorretora: 0.06, pctProdutor: 0,
    })).toEqual({
      comissaoBruta: 14146, issRetido: 0, comissaoLiquida: 14146, impostoCorretora: 849,
      comissaoAposImpostos: 13297, totalImpostos: 849, comissaoProdutor: 0, comissaoCorretora: 13297,
    });
  });

  it('Caso B: exemplo Amanda (prêmio bruto 3417.21 − IOF 234.86)', () => {
    expect(calcularComissao({
      premioLiquidoCentavos: 341721 - 23486, pctComissao: 0.10, pctIssRetido: 0.02,
      aliquotaCorretora: 0.06, pctProdutor: 0,
    })).toEqual({
      comissaoBruta: 31824, issRetido: 636, comissaoLiquida: 31187, impostoCorretora: 1909,
      comissaoAposImpostos: 29278, totalImpostos: 2546, comissaoProdutor: 0, comissaoCorretora: 29278,
    });
  });

  it('Caso C: com produtor a 60%', () => {
    expect(calcularComissao({
      premioLiquidoCentavos: 141460, pctComissao: 0.10, pctIssRetido: 0.02,
      aliquotaCorretora: 0.06, pctProdutor: 0.60,
    })).toEqual({
      comissaoBruta: 14146, issRetido: 283, comissaoLiquida: 13863, impostoCorretora: 849,
      comissaoAposImpostos: 13014, totalImpostos: 1132, comissaoProdutor: 7809, comissaoCorretora: 5206,
    });
  });
});

describe('dividirEmParcelas', () => {
  it('Caso D: 1519.00 em 6 parcelas, diferença na 1ª', () => {
    const p = dividirEmParcelas(151900, 6);
    expect(p).toEqual([25320, 25316, 25316, 25316, 25316, 25316]);
    expect(p.reduce((a, b) => a + b, 0)).toBe(151900);
  });
});
