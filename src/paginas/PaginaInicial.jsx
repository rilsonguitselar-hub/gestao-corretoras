import { textosInicio as t } from '../textos/inicio.js'

/** Tela inicial do módulo (etapa 0): boas-vindas e o que vem nas próximas etapas. */
export default function PaginaInicial({ corretora = null }) {
  return (
    <section className="flex max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-semibold text-slate-900">{t.titulo}</h1>
      <p className="text-lg text-slate-900">{t.boasVindas(corretora)}</p>
      <p className="text-base text-slate-700">{t.explicacao}</p>
      <h2 className="mt-2 text-xl font-semibold text-slate-900">{t.proximas}</h2>
      <ul className="flex list-disc flex-col gap-1 pl-6 text-base text-slate-800">
        {t.etapas.map((etapa) => (
          <li key={etapa}>{etapa}</li>
        ))}
      </ul>
      <p className="text-base text-slate-700">{t.emBreve}</p>
    </section>
  )
}
