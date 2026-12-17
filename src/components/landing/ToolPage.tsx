/**
 * O corpo compartilhado das landings por ferramenta.
 *
 * As três páginas de SEO (`/comprimir-imagem`, `/converter-webp`,
 * `/converter-avif`) e a home são a **mesma ferramenta** com texto diferente.
 * Duplicar o layout seria convidar as quatro a divergirem; o que varia entra
 * por props, e o que é igual — cabeçalho, selo, espaço de trabalho, rodapé —
 * mora aqui.
 *
 * Cada landing chega ao usuário como HTML estático completo: o `h1`, o texto de
 * apoio e o FAQ estão no documento, não montados por JavaScript. É o que faz a
 * página valer alguma coisa para busca, e é de graça — só a fila é `use client`.
 */

import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/Logo'
import { PrivacyBadge } from '@/components/brand/PrivacyBadge'
import { QueueWorkspace, type QueueWorkspaceProps } from '@/components/queue/QueueWorkspace'
import { ThemeToggle } from '@/components/theme/ThemeToggle'

export interface FaqItem {
  question: string
  answer: string
}

export interface ToolPageProps {
  /** Duas linhas: a segunda recebe destaque tipográfico no board. */
  title: ReactNode
  /** Versão em texto puro, para o JSON-LD e para leitores de tela. */
  plainTitle: string
  description: string
  faq?: readonly FaqItem[]
  /** O par que a página já escolheu, quando ela é uma landing de conversão. */
  conversion?: QueueWorkspaceProps['conversion']
  /** Uma frase abaixo do herói: o que esta conversão faz com os pixels. */
  highlight?: string
  children?: ReactNode
}

const NAV = [
  { href: '/', label: 'Início' },
  { href: '/comprimir-imagem/', label: 'Comprimir' },
  { href: '/converter-webp/', label: 'WebP' },
  { href: '/converter-avif/', label: 'AVIF' },
]

export function ToolPage({
  title,
  plainTitle,
  description,
  faq,
  conversion,
  highlight,
  children,
}: ToolPageProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[84rem] flex-col px-5 sm:px-8">
      {/*
        O primeiro elemento focável da página pula direto para a ferramenta.
        Sem ele, quem navega por teclado percorre a barra inteira a cada visita
        — e é um requisito do brief §7, não um enfeite.
      */}
      <a
        href="#ferramenta"
        className="focus:bg-surface-raised focus:border-border focus:text-text sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-10 focus:rounded-button focus:border focus:px-4 focus:py-2"
      >
        Pular para a ferramenta
      </a>

      <header className="flex h-18 items-center justify-between">
        <Logo />
        <nav aria-label="Ferramentas" className="flex items-center gap-7">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-small text-text-muted hover:text-text hidden font-medium transition-colors sm:inline"
            >
              {item.label}
            </a>
          ))}
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex flex-1 flex-col gap-8 pt-6 pb-20 sm:pt-8">
        <div className="grid items-end gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <h1 className="titulo titulo-anima">{title}</h1>

          <div className="apoio-anima flex flex-col gap-3 lg:pb-1.5">
            <p className="text-text-muted max-w-prose text-pretty">{description}</p>
            <PrivacyBadge />
          </div>

          {highlight ? (
            <p className="text-text max-w-prose text-pretty font-medium lg:col-span-2">
              {highlight}
            </p>
          ) : null}
        </div>

        <section id="ferramenta" aria-label={plainTitle} className="scroll-mt-6">
          {/* `exactOptionalPropertyTypes`: passar `conversion={undefined}` não é
              o mesmo que não passar. Espalhar o objeto só quando ele existe é o
              que mantém a prop verdadeiramente opcional. */}
          <QueueWorkspace {...(conversion ? { conversion } : {})} />
        </section>

        {children}

        {faq && faq.length > 0 ? (
          <section
            aria-labelledby="perguntas"
            className="border-border mt-10 grid gap-x-10 gap-y-8 border-t pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          >
            <h2 id="perguntas" className="condensado text-[2.5rem] leading-none">
              Perguntas frequentes
            </h2>

            <dl className="divide-border flex flex-col divide-y">
              {faq.map((item) => (
                <div
                  key={item.question}
                  className="grid gap-x-8 gap-y-2 py-6 first:pt-0 last:pb-0 sm:grid-cols-2"
                >
                  <dt className="text-h3 text-balance">{item.question}</dt>
                  <dd className="text-text-muted text-pretty">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </main>

      <footer className="border-border text-small text-text-muted flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t py-7">
        <span>Compressify · processamento 100% local</span>

        {/*
          O único link para fora do site em toda a aplicação. `rel` com
          `noopener` não é cerimônia: sem ele a aba aberta ganha uma referência
          a esta, e `noreferrer` evita mandar a URL de origem junto — coerente
          com um produto que não manda nada a lugar nenhum.
        */}
        <span>
          Desenvolvido por{' '}
          <a
            href="https://www.linkedin.com/in/igor-cferreira/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text hover:text-signal font-medium underline underline-offset-4 transition-colors"
          >
            Igor de Castro
          </a>
        </span>

        <span className="font-mono">JPG · PNG · WEBP · AVIF</span>
      </footer>
    </div>
  )
}
