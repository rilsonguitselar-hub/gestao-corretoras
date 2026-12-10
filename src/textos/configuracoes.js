// Textos da tela Configurações (decisão G5). Linguagem do dia a dia, sem siglas
// além de ISS, que é o nome do imposto que aparece na nota da seguradora.

export const textosConfiguracoes = {
  titulo: 'Configurações',
  impostos: 'Impostos',
  explicacao: 'Valem para os negócios novos. Os negócios já contratados guardam os valores do dia da contratação.',
  carregando: 'Carregando as configurações...',
  semMigracao:
    'As configurações ainda não estão no banco de dados. Para o suporte: aplique a migração g0001 e inclua "gestao" em Project Settings > API > Exposed schemas.',
  erroAoCarregar: 'Não foi possível carregar as configurações. Recarregue a página para tentar de novo.',

  aliquota: 'Alíquota de imposto da corretora',
  dicaAliquota: 'Percentual de imposto que a corretora paga sobre a comissão. Exemplo: 6. Grava ao sair do campo.',
  sufixo: '%',
  errosAliquota: {
    vazio: 'Digite a alíquota. Exemplo: 6.',
    invalido: 'Use só números, com vírgula se precisar. Exemplo: 5,5.',
    fora_da_faixa: 'A alíquota vai de 0 a 100.',
    casas: 'Use no máximo duas casas depois da vírgula. Exemplo: 5,25.',
  },

  modoIss: 'Como tratar o ISS retido pela seguradora',
  dicaModoIss: 'Na dúvida, confirme com o contador da corretora.',
  modos: {
    somar: {
      rotulo: 'Somar ao imposto',
      explicacao: 'O ISS que a seguradora já descontou entra junto com o imposto da corretora. É como a planilha faz hoje.',
    },
    abater_do_imposto: {
      rotulo: 'Abater do imposto',
      explicacao: 'O ISS que a seguradora já descontou é tirado do imposto da corretora, para não pagar duas vezes.',
    },
  },

  gravado: 'Gravado.',
  desfazer: 'Desfazer',
  desfeito: 'Pronto, voltou ao que era antes.',
  gravando: 'Gravando...',
  semPermissao: 'Só quem administra a corretora pode mudar as configurações.',
  erroAoGravar: 'Não foi possível gravar. Confira a internet e tente de novo.',
}
