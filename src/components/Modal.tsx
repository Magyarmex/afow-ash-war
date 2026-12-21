import { useEffect, useId, useRef, type ReactNode } from 'react'
import { playCue } from '../ui/audio'

interface ModalProps {
  title: string
  eyebrow?: string
  onClose?: () => void
  children: ReactNode
  className?: string
  tutorialId?: string
}

export function Modal({
  title,
  eyebrow,
  onClose,
  children,
  className,
  tutorialId,
}: ModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus = document.activeElement as HTMLElement | null
    if (!dialog.contains(document.activeElement)) {
      const firstFocusable = dialog.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      ;(firstFocusable ?? dialog).focus()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const backdrops = document.querySelectorAll('.modal-backdrop')
      if (backdrops[backdrops.length - 1] !== backdropRef.current) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (onCloseRef.current) playCue('back')
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null)
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault()
        focusable[0].focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    const handleFocusIn = (event: FocusEvent) => {
      const backdrops = document.querySelectorAll('.modal-backdrop')
      if (backdrops[backdrops.length - 1] !== backdropRef.current) return
      const target = event.target
      if (target instanceof Node && dialog.contains(target)) return
      const firstFocusable = dialog.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      ;(firstFocusable ?? dialog).focus()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus()
    }
  }, [])

  return (
    <div
      ref={backdropRef}
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && onClose) {
          playCue('back')
          onClose()
        }
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className={className ? `modal ${className}` : 'modal'}
        data-tutorial={tutorialId}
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
            <button
              type="button"
              className="modal__close"
              data-cue="back"
              onClick={onClose}
            >
              Close
            </button>
          ) : null}
        </header>
        <div className="modal__body">{children}</div>
      </section>
    </div>
  )
}
