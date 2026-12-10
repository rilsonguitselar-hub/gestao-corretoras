import { textos } from '../textos/interface.js'

/**
 * Moldura das telas de antes do sistema abrir (login, troca de senha, acesso
 * não liberado, erro de configuração): nome do sistema e um cartão no meio.
 */
export default function TelaDeEntrada({ titulo, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-100 px-4 py-10 sm:py-16">
      <p className="mb-6 text-2xl font-semibold text-slate-900">{textos.nomeDoApp}</p>
      <main className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-slate-300 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">{titulo}</h1>
        {children}
      </main>
    </div>
  )
}
