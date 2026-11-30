import { Check } from 'lucide-react'

interface ToastProps {
  message: string | null
  announcement: string
}

export function Toast({ message, announcement }: ToastProps) {
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      {message && (
        <div className="toast-pill" role="status">
          <Check size={14} aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </>
  )
}
