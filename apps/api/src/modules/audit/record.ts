import type { Database } from '../../database/index.ts';
import { toAuditRow, type AuditEvent } from './events.ts';
import { auditEvents } from './schema.ts';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export async function recordAuditEvent(tx: Transaction, event: AuditEvent): Promise<void> {
  await tx.insert(auditEvents).values(toAuditRow(event));
}
