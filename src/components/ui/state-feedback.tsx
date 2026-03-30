import { AlertTriangle, CheckCircle2, Loader2, Inbox } from "lucide-react"
import { Button } from "@/components/ui/button"

interface StateBaseProps {
  title: string
  description?: string
}

interface StateActionProps {
  actionLabel?: string
  onAction?: () => void
}

export function StateLoading({ title, description }: StateBaseProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 px-6 py-10 text-center"
    >
      <Loader2 className="h-5 w-5 animate-spin text-violet-400" aria-hidden="true" />
      <p className="text-base font-medium text-slate-100">{title}</p>
      {description && <p className="max-w-xl text-sm text-slate-300">{description}</p>}
    </div>
  )
}

export function StateEmpty({ title, description, actionLabel, onAction }: StateBaseProps & StateActionProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 px-6 py-10 text-center"
    >
      <Inbox className="h-5 w-5 text-slate-300" aria-hidden="true" />
      <p className="text-base font-medium text-slate-100">{title}</p>
      {description && <p className="max-w-xl text-sm text-slate-300">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="outline" className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

export function StateError({ title, description, actionLabel, onAction }: StateBaseProps & StateActionProps) {
  return (
    <div
      role="alert"
      className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-lg border border-red-900/70 bg-red-950/20 px-6 py-10 text-center"
    >
      <AlertTriangle className="h-5 w-5 text-red-400" aria-hidden="true" />
      <p className="text-base font-medium text-slate-100">{title}</p>
      {description && <p className="max-w-xl text-sm text-slate-300">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="outline" className="mt-1 border-red-800 text-red-100 hover:bg-red-900/40">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

export function StateSuccess({ title, description }: StateBaseProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 rounded-md border border-emerald-900/70 bg-emerald-950/20 px-3 py-2"
    >
      <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-emerald-200">{title}</p>
        {description && <p className="text-xs text-emerald-100/90">{description}</p>}
      </div>
    </div>
  )
}
