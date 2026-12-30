import type { ReactNode } from 'react'
import { useEffect, useId, useRef } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** A pop-up window. Render it to open it; Escape or the backdrop closes it. */
export function Dialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault() // let React remove the dialog
        onClose()
      }}
      onMouseDown={(event) => event.target === ref.current && onClose()}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-card text-ink backdrop:bg-black/55"
    >
      <div className="p-6">
        <h2 id={titleId} className="mb-4 text-2xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}
