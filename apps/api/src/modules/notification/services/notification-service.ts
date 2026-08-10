import {
  findEventBySource,
  insertEvent,
  insertDeliveryRecordsIgnoringDuplicates,
  listDeliveryRecordsForRecipient,
  findDeliveryRecordById,
  markDeliveryRecordRead,
  countUnreadForRecipient,
  type NotificationEventRow,
  type NotificationDeliveryRecordRow,
} from "../repositories/notification-repository";

/**
 * Notification Service (Phase 4) - the reusable engine any Phase 1-3
 * module calls to raise a Notification Event. See schema/
 * communication.ts's docblock for why fan-out happens synchronously
 * in-process rather than via a background job queue.
 *
 * IDEMPOTENCY (02_SYSTEM_ARCHITECTURE.md Section 11 / 4.6,
 * 04_API_STANDARDS.md Section 20): raiseNotificationEvent is safe to
 * call more than once for the same (sourceType, sourceId, eventType) -
 * the DB-level unique constraint on notification_event makes a second
 * call a no-op that returns the EXISTING event rather than creating a
 * duplicate, and the delivery fan-out uses onConflictDoNothing so even
 * a retried fan-out for the same event never double-delivers to a
 * recipient.
 */

export interface RaiseNotificationEventInput {
  schoolId: string;
  branchId?: string | undefined;
  sourceModule: string;
  sourceType: string;
  sourceId?: string | undefined;
  eventType: string;
  templateKey?: string | undefined;
  payload: Record<string, unknown>;
  recipientUserIds: string[];
  actorUserId: string;
}

export async function raiseNotificationEvent(input: RaiseNotificationEventInput): Promise<{
  event: NotificationEventRow;
  deliveryRecords: NotificationDeliveryRecordRow[];
  wasAlreadyRaised: boolean;
}> {
  const existing = await findEventBySource(
    input.sourceType,
    input.sourceId ?? null,
    input.eventType,
  );
  if (existing) {
    const deliveryRecords = await insertDeliveryRecordsIgnoringDuplicates(
      input.recipientUserIds.map((recipientUserId) => ({
        notificationEventId: existing.id,
        recipientUserId,
        channel: "in_app" as const,
      })),
    );
    return { event: existing, deliveryRecords, wasAlreadyRaised: true };
  }

  const event = await insertEvent({
    schoolId: input.schoolId,
    branchId: input.branchId,
    sourceModule: input.sourceModule,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    eventType: input.eventType,
    templateKey: input.templateKey,
    payload: input.payload,
    createdBy: input.actorUserId,
  });

  const deliveryRecords = await insertDeliveryRecordsIgnoringDuplicates(
    input.recipientUserIds.map((recipientUserId) => ({
      notificationEventId: event.id,
      recipientUserId,
      channel: "in_app" as const,
    })),
  );

  return { event, deliveryRecords, wasAlreadyRaised: false };
}

export class NotificationCrossTenantAccessError extends Error {
  constructor() {
    super("You do not have access to this notification.");
    this.name = "NotificationCrossTenantAccessError";
  }
}

export async function listMyNotifications(
  callerUserId: string,
  unreadOnly: boolean,
  page: number,
  pageSize: number,
) {
  return listDeliveryRecordsForRecipient(callerUserId, unreadOnly, page, pageSize);
}

export async function getMyUnreadCount(callerUserId: string): Promise<number> {
  return countUnreadForRecipient(callerUserId);
}

export async function markNotificationRead(
  deliveryRecordId: string,
  callerUserId: string,
): Promise<NotificationDeliveryRecordRow> {
  const record = await findDeliveryRecordById(deliveryRecordId);
  if (!record || record.recipientUserId !== callerUserId) {
    throw new NotificationCrossTenantAccessError();
  }
  const updated = await markDeliveryRecordRead(deliveryRecordId);
  if (!updated) throw new NotificationCrossTenantAccessError();
  return updated;
}
