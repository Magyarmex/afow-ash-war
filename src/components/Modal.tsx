import { useEffect, useId, type ReactNode } from 'react'

interface ModalProps {
  title: string
  eyebrow?: string
  onClose?: () => void
  children: ReactNode
  className?: string
}

export function Modal({ title, eyebrow, onClose, children, className }: ModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!onClose) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
    >
      <section
        className={className ? `modal ${className}` : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="modal__header">
          <div>
            {eyebrow ? <p className="modal__eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId} className="modal__title">
              {title}
            </h2>
          </div>
          {onClose ? (
            <button type="button" className="modal__close" onClick={onClose}>
              Close
            </button>
          ) : null}
        </header>
        <div className="modal__body">{children}</div>
      </section>
    </div>
  )
}
