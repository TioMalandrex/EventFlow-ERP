import { prisma } from './prisma'

export interface AuditParams {
  eventId?: string
  model: string
  modelId: string
  action: 'create' | 'update' | 'delete'
  changedBy: string
  /** field-level changes: record from field name to [oldValue, newValue] */
  changes?: Record<string, [unknown, unknown]>
}

/**
 * Records an audit entry for a mutation.
 * Errors are swallowed so that audit failures never break the main operation.
 */
export async function recordAudit(params: AuditParams): Promise<void> {
  try {
    const { eventId, model, modelId, action, changedBy, changes } = params

    if (changes && Object.keys(changes).length > 0) {
      // One row per changed field
      await Promise.all(
        Object.entries(changes).map(([field, [oldValue, newValue]]) =>
          prisma.auditLog.create({
            data: {
              eventId: eventId ?? null,
              model,
              modelId,
              action,
              field,
              oldValue: oldValue != null ? String(oldValue) : null,
              newValue: newValue != null ? String(newValue) : null,
              changedBy,
              changedAt: new Date(),
            },
          })
        )
      )
    } else {
      // Single row for non-field-level actions (delete, create)
      await prisma.auditLog.create({
        data: {
          eventId: eventId ?? null,
          model,
          modelId,
          action,
          changedBy,
          changedAt: new Date(),
        },
      })
    }
  } catch {
    // Audit failure must never break the caller
  }
}

/**
 * Builds a changes map by comparing oldRecord and newData.
 * Only includes fields that actually changed.
 */
export function diffFields(
  oldRecord: Record<string, unknown>,
  newData: Record<string, unknown>
): Record<string, [unknown, unknown]> {
  const changes: Record<string, [unknown, unknown]> = {}
  for (const [key, newVal] of Object.entries(newData)) {
    const oldVal = oldRecord[key]
    // Compare serialized to handle Decimal objects
    if (String(oldVal) !== String(newVal)) {
      changes[key] = [oldVal, newVal]
    }
  }
  return changes
}
