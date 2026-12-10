import { useState } from 'react'
import Aviso from './componentes/Aviso.jsx'
import MenuLateral from './componentes/MenuLateral.jsx'
import Configuracoes from './paginas/Configuracoes.jsx'
import PaginaInicial from './paginas/PaginaInicial.jsx'
import TrocarSenha from './paginas/TrocarSenha.jsx'
import { repositorioDeConfiguracoes } from './servicos/configuracoes/index.js'
import { emDemonstracao } from './servicos/supabase.js'
import { podeVerConfiguracoes } from './servicos/perfil.js'
import { textos } from './textos/interface.js'

// Menu do módulo (etapa 0). As telas das próximas etapas aparecem como
// "Em breve" e ainda não abrem (decisão G9). Configurações, só para o admin.
function itensDoMenu(perfil) {
  return [
    'inicio',
    { chave: 'segurados', emBreve: true },
    { chave: 'negocios', emBreve: true },
    { chave: 'renovacoes', emBreve: true },
    { chave: 'comissoes', emBreve: true },
    {
      grupo: 'cadastros',
      itens: [
        { chave: 'produtores', emBreve: true },
        { chave: 'seguradoras', emBreve: true },
        { chave: 'comissoesPadrao', emBreve: true },
      ],
    },
    ...(podeVerConfiguracoes(perfil) ? ['configuracoes'] : []),
  ]
}

/**
 * @param {object} props
 * @param {string|null} [props.corretora] nome da corretora de quem entrou, mostrado no topo (nulo na demonstração)
 * @param {string|null} [props.usuario] e-mail de quem entrou
 * @param {'admin'|'operador'|'produtor'} [props.perfil] perfil no módulo (decisão G3); na demonstração, admin
 * @param {(() => void)|null} [props.aoSair] sai do sistema; sem ele (demonstração), não aparece "Sair"
 * @param {((senha: string) => Promise<void>)|null} [props.aoTrocarSenha] grava a senha nova; sem ele (demonstração), não aparece "Trocar minha senha"
 */
export default function App({ corretora = null, usuario = null, perfil = 'admin', aoSair = null, aoTrocarSenha = null }) {
  const [tela, setTela] = useState('inicio')
  const veConfiguracoes = podeVerConfiguracoes(perfil)

  return (
    <MenuLateral itens={itensDoMenu(perfil)} telaAtual={tela} aoIr={setTela} usuario={usuario} aoTrocarSenha={aoTrocarSenha} aoSair={aoSair}>
      {(botaoDoMenu) => (
        <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
          <header className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {botaoDoMenu}
            {corretora ? <p className="mr-auto text-lg font-semibold text-slate-900">{corretora}</p> : <span className="mr-auto" />}
          </header>
          {emDemonstracao && <Aviso tipo="atencao">{textos.demonstracao}</Aviso>}
          <main className="flex flex-col gap-6">
            {tela === 'inicio' && <PaginaInicial corretora={corretora} />}
            {tela === 'configuracoes' && veConfiguracoes && <Configuracoes repositorio={repositorioDeConfiguracoes} />}
            {tela === 'senha' && aoTrocarSenha && <TrocarSenha gravar={aoTrocarSenha} aoVoltar={() => setTela('inicio')} />}
          </main>
        </div>
      )}
    </MenuLateral>
  )
}
