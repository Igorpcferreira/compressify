/**
 * O card de arquivo — o componente-assinatura do design system.
 *
 * A regra de re-render mora aqui: o card assina **um** item por `id`. Um evento
 * de progresso troca a referência daquele item e de mais nenhum, então os
 * outros 49 cards não repintam (docs/PLANO.md §1.4). Qualquer seletor que
 * derive objeto novo — `items` inteiro, um `.map`, um `{...}` — anula isso.
 *
 * A barra de progresso é `role="progressbar"` de verdade, com `aria-valuenow`:
 * quem usa leitor de tela precisa saber que 62% é 62%, não que existe uma div
 * verde.
 */

'use client'

import {
  CircleCheckBig,
  CircleX,
  Columns2,
  Download,
  Image as ImageIcon,
  TriangleAlert,
  X,
} from 'lucide-react'
import { memo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatBytes, formatDuration, formatPercent, formatSavedPercent } from '@/lib/format'
import { selectItem, selectMode, useQueueStore, type QueueItem } from '@/store/queue'
import { CompareDialog } from './CompareDialog'

const STATUS_LABEL: Record<QueueItem['status'], string> = {
  queued: 'Na fila',
  running: 'Processando',
  success: 'Concluído',
  warning: 'Concluído com aviso',
  error: 'Falhou',
  cancelled: 'Cancelado',
}

function statusLine(item: QueueItem, verb: string): string {
  if (item.status === 'running') return `${verb} · ${formatPercent(item.percent)}`
  if (item.status === 'queued') return 'Na fila'
  if (item.status === 'cancelled') return 'Cancelado'
  if (item.status === 'error') return item.message ?? 'Falhou'
  if (item.status === 'warning') return item.message ?? 'Concluído com aviso'
  return item.durationMs === null ? 'Concluído' : `Concluído em ${formatDuration(item.durationMs)}`
}

function Thumb({ status }: { status: QueueItem['status'] }) {
  const failed = status === 'error'

  return (
    <span
      className={cn(
        'rounded-thumb flex size-11 flex-none items-center justify-center',
        failed
          ? 'bg-error/10 text-error'
          : status === 'success'
            ? 'bg-signal-tint-strong text-signal-deep dark:text-signal'
            : 'bg-surface text-text-muted',
      )}
    >
      {failed ? (
        <CircleX size={22} strokeWidth={1.75} aria-hidden />
      ) : status === 'warning' ? (
        <TriangleAlert size={22} strokeWidth={1.75} aria-hidden />
      ) : status === 'success' ? (
        <CircleCheckBig size={22} strokeWidth={1.75} aria-hidden />
      ) : (
        <ImageIcon size={22} strokeWidth={1.75} aria-hidden />
      )}
    </span>
  )
}

/**
 * Progresso enquanto roda, balança quando termina.
 *
 * A trilha inteira é o arquivo original. Ao concluir, o trecho escuro encolhe
 * até o tamanho que sobrou e o verde que aparece atrás é o espaço recuperado,
 * que é exatamente o que a marca diz que o Signal significa. Arquivo que cresceu
 * não tem espaço recuperado: fica âmbar por inteiro, como o badge.
 */
function ProgressBar({ item }: { item: QueueItem }) {
  const done = item.status === 'success' || item.status === 'warning'
  const width = done ? 100 : item.status === 'error' ? 100 : item.percent
  const saved = Math.round(item.savedPercent ?? 0)

  return (
    <div
      role="progressbar"
      aria-label={`Progresso de ${item.name}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      className="bg-border relative h-2 overflow-hidden rounded-full"
    >
      <div
        className={cn(
          'h-full transition-[width] duration-200',
          item.status === 'error'
            ? 'bg-error'
            : item.status === 'cancelled'
              ? 'bg-slate'
              : done && saved < 0
                ? 'bg-warning'
                : 'bg-signal',
        )}
        style={{ width: `${width}%` }}
      />
      {done && saved >= 0 ? (
        <div
          className="bg-text border-surface-raised absolute inset-y-0 left-0 animate-[encolher_700ms_cubic-bezier(0.22,1,0.36,1)] border-r-2"
          style={{ width: `${100 - saved}%` }}
        />
      ) : null}
    </div>
  )
}

export const FileCard = memo(function FileCard({ id }: { id: string }) {
  const item = useQueueStore(selectItem(id))
  /**
   * Um card que está convertendo não está "comprimindo". O seletor devolve uma
   * string, não um objeto, e o modo só muda com a fila parada (os controles
   * ficam travados durante o lote) — nenhum evento de progresso passa por aqui.
   */
  const mode = useQueueStore(selectMode)
  const cancelItem = useQueueStore((state) => state.cancelItem)
  const removeItem = useQueueStore((state) => state.removeItem)
  const downloadItem = useQueueStore((state) => state.downloadItem)
  /**
   * A modal aberta é estado **do card**, não da store: ela é local, some com o
   * card e não interessa a mais ninguém. Guardá-la na store faria um evento de
   * progresso de outro arquivo passar por aqui.
   */
  const [comparing, setComparing] = useState(false)

  if (!item) return null

  const running = item.status === 'running' || item.status === 'queued'
  const finished = item.status === 'success' || item.status === 'warning'
  /**
   * A cor segue o **número que está na tela**, e por isso usa o mesmo
   * arredondamento do `formatSavedPercent`: um "+180%" pintado de verde é a
   * interface mentindo com CSS, e um "0%" âmbar seria a mesma mentira ao
   * contrário. Converter para um formato mais fiel produz arquivo maior — isso
   * é correto, e o âmbar diz "repare nisto", não "deu errado".
   */
  const grew = Math.round(item.savedPercent ?? 0) < 0

  return (
    <li
      className={cn(
        'rounded-file @container flex flex-col gap-3.5 border p-4',
        item.status === 'error' ? 'border-error/60 bg-error/4' : 'border-border bg-surface-raised',
      )}
    >
      {/*
        O card decide a própria forma pela largura **dele**, e não pela da
        janela: ao lado do painel de ajustes ele pode estar estreito numa tela
        larga. Sem espaço, vira duas linhas: identificação em cima, números e
        ações embaixo. Com a linha única num card estreito o nome do arquivo era
        truncado até não sobrar caractere nenhum.
      */}
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <Thumb status={item.status} />

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="contents">
              <span className="text-data truncate font-mono font-medium" title={item.path}>
                {item.name}
              </span>
              <span
                className={cn(
                  'text-small',
                  item.status === 'error' ? 'text-error-text dark:text-error' : 'text-text-muted',
                )}
              >
                {statusLine(item, mode === 'convert' ? 'Convertendo' : 'Comprimindo')}
              </span>
            </div>
          </div>
        </div>

        <div className="text-data flex flex-wrap items-center gap-x-2.5 gap-y-3 font-mono @2xl:flex-none @2xl:flex-nowrap">
          <span className={cn('text-text-muted', finished && 'line-through')}>
            {formatBytes(item.originalBytes)}
          </span>
          <span className="text-text-muted" aria-hidden>
            →
          </span>

          {finished && item.compressedBytes !== null ? (
            <>
              <span className="font-bold">{formatBytes(item.compressedBytes)}</span>
              <span
                className={cn(
                  'h-badge rounded-badge condensado inline-flex items-center px-2 text-[1.125rem]',
                  grew ? 'bg-warning text-ink' : 'bg-signal text-on-signal',
                )}
              >
                {formatSavedPercent(item.savedPercent ?? 0)}
              </span>
            </>
          ) : item.status === 'error' ? (
            <span className="text-error-text dark:text-error font-bold">falhou</span>
          ) : (
            <span className="text-text-muted">—</span>
          )}

          {/* Comparar e remover são só ícone: com texto nos três, o botão que importa não se destacava. */}
          <span className="flex items-center gap-1.5 font-sans @max-2xl:w-full">
            {finished && item.blob ? (
              <Button
                size="icon"
                variant="ghost"
                title="Comparar antes e depois"
                onClick={() => setComparing(true)}
                aria-label={`Comparar ${item.name} antes e depois`}
              >
                <Columns2 size={17} aria-hidden />
              </Button>
            ) : null}

            {finished && item.blob ? (
              <Button
                size="sm"
                className="@max-2xl:flex-1"
                onClick={() => downloadItem(id)}
                aria-label={`Baixar ${item.outputName ?? item.name}`}
                title={item.outputName ?? undefined}
              >
                <Download size={15} aria-hidden />
                Baixar
              </Button>
            ) : null}

            {running ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => cancelItem(id)}
                aria-label={`Cancelar ${item.name}`}
              >
                <X size={15} aria-hidden />
                Cancelar
              </Button>
            ) : (
              <Button
                size="icon"
                variant="ghost"
                onClick={() => removeItem(id)}
                aria-label={`Remover ${item.name} da fila`}
                title={`${STATUS_LABEL[item.status]} — remover da fila`}
              >
                <X size={17} aria-hidden />
              </Button>
            )}
          </span>
        </div>
      </div>

      <ProgressBar item={item} />

      {/*
        Montada só enquanto aberta: as duas object URLs da comparação nascem
        com ela e morrem com ela. Cinquenta cards com a modal sempre montada
        seriam cem URLs segurando o lote inteiro na memória.
      */}
      {comparing ? <CompareDialog item={item} onClose={() => setComparing(false)} /> : null}
    </li>
  )
})
