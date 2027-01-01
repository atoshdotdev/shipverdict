import type { Transaction } from '../../database/index.ts';
import { toAuditRow, type AuditEvent } from './events.ts';
import { auditEvents } from './schema.ts';

export async function recordAuditEvent(tx: Transaction, event: AuditEvent): Promise<void> {
  await tx.insert(auditEvents).values(toAuditRow(event));
}
