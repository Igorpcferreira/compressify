/**
 * A grade de links entre as conversões.
 *
 * Não é enfeite de rodapé: é o que impede as doze landings de nascerem órfãs.
 * Uma página que só existe no `sitemap.xml` e não é apontada por nenhum link do
 * próprio site é rastreada de má vontade e some — o sitemap declara a
 * existência, o link interno é o que dá razão para visitar.
 *
 * Componente de servidor: sai como HTML no documento, sem custar um byte de
 * JavaScript. São `<a>` comuns em vez de `next/link` pela mesma razão que o
 * resto do cabeçalho — a exportação é estática e não há prefetch para ganhar.
 */

import { CONVERSION_PAIRS, FORMATS } from '@/lib/conversions'

export interface ConversionLinksProps {
  /** O par da página atual, que não se linka a si mesma. */
  current?: string
}

export function ConversionLinks({ current }: ConversionLinksProps) {
  const pairs = CONVERSION_PAIRS.filter((pair) => pair.slug !== current)

  // Uma coluna por formato de origem: a pergunta de quem chega é "o que eu tenho
  // na mão?", e doze pares em lista corrida obrigavam a ler todos para achar o seu.
  const groups = FORMATS.map((format) => ({
    format,
    pairs: pairs.filter((pair) => pair.from.id === format.id),
  }))

  return (
    <section
      aria-labelledby="conversoes"
      className="border-border mt-10 flex flex-col gap-8 border-t pt-12"
    >
      <div className="flex flex-col gap-3">
        <h2 id="conversoes" className="condensado text-[2.5rem] leading-none">
          Todas as conversões
        </h2>
        <p className="text-text-muted max-w-prose text-pretty">
          Cada par tem sua página, e todas usam a mesma ferramenta desta aqui — o formato de destino
          já vem escolhido.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {groups.map(({ format, pairs: links }) => (
          <div key={format.id}>
            <p aria-hidden className="condensado pb-3 text-[2rem] leading-none">
              {format.label}
            </p>
            <ul className="border-text border-t-2">
              {links.map((pair) => (
                <li key={pair.slug} className="border-border border-b">
                  <a
                    href={`/${pair.slug}/`}
                    className="text-small text-text-muted hover:text-text group flex items-center gap-1.5 py-3 font-medium transition-colors"
                  >
                    {pair.from.label}{' '}
                    <span
                      aria-hidden
                      className="group-hover:text-signal-deep dark:group-hover:text-signal transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>{' '}
                    <span className="sr-only">para</span> <span>{pair.to.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
