// Textos da tela inicial do módulo.

export const textosInicio = {
  titulo: 'Início',
  boasVindas: (corretora) =>
    corretora ? `Bem-vindo à gestão de apólices da ${corretora}.` : 'Bem-vindo à gestão de apólices.',
  explicacao:
    'Aqui a corretora vai acompanhar apólices, vencimentos, renovações, comissões e repasses, usando os mesmos segurados, seguradoras e corretores do Painel de Cobrança.',
  proximas: 'O que vem nas próximas etapas',
  etapas: [
    'Cadastros: dados a mais dos segurados, seguradoras, produtores e comissões padrão.',
    'Negócios e apólices, com o cálculo da comissão e dos impostos.',
    'Vencimentos e renovações.',
    'Comissões recebidas e repasses aos produtores.',
    'Importação da planilha da corretora.',
  ],
  emBreve: 'As telas que ainda não estão prontas aparecem no menu como "Em breve".',
}
