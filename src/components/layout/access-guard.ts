export const BLOCKED_BY_ADMIN_ERROR = "Acesso bloqueado por administrador"
export const ACCESS_BLOCKED_EVENT = "eventflow:access-blocked"

export function isBlockedByAdminResponse(status: number, payload: unknown) {
  if (status !== 403 || !payload || typeof payload !== "object") return false
  const error = (payload as { error?: unknown }).error
  return typeof error === "string" && error === BLOCKED_BY_ADMIN_ERROR
}

export function notifyAccessBlocked() {
  window.dispatchEvent(new Event(ACCESS_BLOCKED_EVENT))
}
