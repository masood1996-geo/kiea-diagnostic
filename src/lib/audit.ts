import type { AuditEvent, AuditEventType, DiagnosticCase } from './types';

export function createAuditEvent(
  diagnosticCase: DiagnosticCase,
  type: AuditEventType,
  summary: string,
  options: { actor?: string; entityId?: string; payload?: Record<string, unknown> } = {}
): AuditEvent {
  return {
    id: crypto.randomUUID(),
    caseId: diagnosticCase.id,
    type,
    actor: options.actor || diagnosticCase.context.leadAssessor || 'Unknown reviewer',
    createdAt: new Date().toISOString(),
    summary,
    entityId: options.entityId,
    payload: options.payload,
  };
}

export function appendAuditEvent(diagnosticCase: DiagnosticCase, event: AuditEvent): DiagnosticCase {
  return {
    ...diagnosticCase,
    auditEvents: [...diagnosticCase.auditEvents, event],
    updatedAt: event.createdAt,
  };
}
