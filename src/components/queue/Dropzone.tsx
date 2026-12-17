/**
 * O dropzone — três caminhos de entrada, um componente.
 *
 * Decisões que valem registro:
 *
 * - **É um `<button>`, não uma `div` com `onClick`.** Ganha Enter, Espaço,
 *   foco e papel de botão sem nenhuma linha de ARIA. O brief §7 pede
 *   "totalmente operável por teclado"; a forma mais confiável de conseguir isso
 *   é usar o elemento que já é.
 * - **Dois inputs escondidos**, um com `webkitdirectory`. Não dá para alternar
 *   o atributo no mesmo input de forma confiável entre navegadores, e um seletor
 *   de pasta que às vezes abre arquivos é pior que dois botões honestos.
 * - **Contador de `dragenter`/`dragleave`.** Sem ele, arrastar sobre um filho
 *   dispara `dragleave` do pai e a moldura pisca. É o bug clássico deste
 *   componente.
 * - **Colar (Ctrl+V)** entra de graça: `ClipboardEvent.clipboardData` tem a
 *   mesma forma de `DataTransfer`. Print de tela vira job sem nome de arquivo,
 *   e o motor resolve o formato pelo MIME.
 */

'use client'

import { FolderOpen, ImagePlus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { collectDroppedFiles, collectInputFiles } from '@/lib/files'

export interface DropzoneProps {
  onFiles(files: readonly File[]): void
  disabled?: boolean
  /** Com a fila cheia o palco encolhe: quem manda na tela passa a ser o resultado. */
  compact?: boolean
}

/**
 * O símbolo da marca em escala de cenário: o colchete é o arquivo e a seta entra
 * nele. Ao passar o mouse ou arrastar algo por cima, ela avança, que é o gesto
 * que a página está pedindo. Decorativo, então fora da árvore de acessibilidade.
 */
function StageMark({ dragging, compact }: { dragging: boolean; compact: boolean }) {
  return (
    <svg
      viewBox="7 4 22 24"
      fill="none"
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute',
        compact
          ? 'top-1/2 right-8 hidden h-[62%] -translate-y-1/2 sm:block'
          : 'right-5 bottom-5 h-[min(6rem,20vw)] sm:right-10 sm:bottom-auto sm:top-1/2 sm:h-[62%] sm:-translate-y-1/2',
      )}
    >
      <path
        d="M26 6H9V26H26"
        stroke={dragging ? 'var(--color-white)' : 'var(--color-on-signal)'}
        strokeWidth="3.4"
        strokeLinecap="square"
      />
      <path
        d="M26 11L19.5 16L26 21"
        stroke={dragging ? 'var(--color-signal)' : 'var(--color-white)'}
        strokeWidth="3.4"
        strokeLinecap="square"
        className={cn(
          'transition-transform duration-500 ease-out group-hover/palco:-translate-x-[3px]',
          dragging && '-translate-x-[3px]',
        )}
      />
    </svg>
  )
}

export function Dropzone({ onFiles, disabled = false, compact = false }: DropzoneProps) {
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const folderInput = useRef<HTMLInputElement>(null)

  const receive = useCallback(
    (files: readonly File[]) => {
      if (files.length > 0) onFiles(files)
    },
    [onFiles],
  )

  useEffect(() => {
    if (disabled) return

    function onPaste(event: ClipboardEvent): void {
      const transfer = event.clipboardData
      if (!transfer) return

      void collectDroppedFiles(transfer).then(receive)
    }

    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('paste', onPaste)
    }
  }, [disabled, receive])

  function onDragEnter(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    depth.current += 1
    setDragging(true)
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    depth.current -= 1
    if (depth.current <= 0) {
      depth.current = 0
      setDragging(false)
    }
  }

  function onDragOver(event: DragEvent<HTMLDivElement>): void {
    // Sem isto o navegador abre o arquivo numa aba nova em vez de soltar aqui.
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    depth.current = 0
    setDragging(false)
    if (disabled) return

    void collectDroppedFiles(event.dataTransfer).then(receive)
  }

  function pick(input: HTMLInputElement | null): void {
    const files = collectInputFiles(input)
    receive(files)
    // Zerar permite escolher a mesma pasta de novo — sem isto o `change` não
    // dispara na segunda vez.
    if (input) input.value = ''
  }

  return (
    <div
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={cn(
        'group/palco rounded-stage relative flex flex-1 flex-col overflow-hidden transition-colors',
        dragging ? 'bg-ink text-white' : 'bg-signal text-on-signal',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <StageMark dragging={dragging} compact={compact} />

      <button
        type="button"
        disabled={disabled}
        onClick={() => fileInput.current?.click()}
        className={cn(
          'focus-visible:outline-ink relative z-1 flex w-full flex-1 flex-col items-start gap-3 text-left focus-visible:-outline-offset-8',
          compact ? 'px-6 pt-6 pb-4 sm:px-8' : 'px-6 pt-8 pb-8 sm:px-10 sm:pt-10',
        )}
      >
        <span
          className={cn(
            'condensado text-balance',
            compact
              ? 'max-w-[24ch] text-[1.625rem] leading-none'
              : 'max-w-[11ch] text-[2.5rem] leading-[0.95] sm:text-[3.5rem]',
          )}
        >
          {dragging
            ? 'Solte para adicionar à fila'
            : 'Arraste seus arquivos ou clique para selecionar'}
        </span>
        <span className="text-small font-medium">
          JPG · PNG · WEBP · AVIF — sem limite, sem upload
        </span>
      </button>

      <div
        className={cn(
          'relative z-1 flex flex-wrap items-center gap-2.5 px-6',
          compact ? 'pb-6 sm:px-8' : 'pb-8 max-sm:pr-32 sm:px-10 sm:pb-10',
        )}
      >
        <Button
          variant="ink"
          size={compact ? 'sm' : 'md'}
          disabled={disabled}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlus size={17} aria-hidden />
          Escolher arquivos
        </Button>
        <Button
          variant="ink-outline"
          size={compact ? 'sm' : 'md'}
          className={cn(dragging && 'text-white')}
          disabled={disabled}
          onClick={() => folderInput.current?.click()}
        >
          <FolderOpen size={17} aria-hidden />
          Escolher pasta
        </Button>
      </div>

      <input
        ref={fileInput}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={() => pick(fileInput.current)}
      />
      <input
        ref={folderInput}
        type="file"
        multiple
        // Atributo não padronizado, sem tipagem no React — é como o Chrome, o
        // Edge e o Firefox expõem seleção de pasta.
        {...{ webkitdirectory: '' }}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={() => pick(folderInput.current)}
      />
    </div>
  )
}
