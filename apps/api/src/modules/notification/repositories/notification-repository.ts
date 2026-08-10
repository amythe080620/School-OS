import { eq, and, desc, sql as sqlOp, isNull, type SQL } from "drizzle-orm";
import { getDatabaseClient, schema } from "@school-os/database";

/** Notification Repository (Phase 4) - mirrors attendance-repository.ts's structure. */

export interface NotificationEventRow {
  id: string;
  schoolId: string;
  branchId: string | null;
  sourceModule: string;
  sourceType: string;
  sourceId: string | null;
  eventType: string;
  templateKey: string | null;
  payload: Record<string, unknown>;
  createdAt: Date;
}

export interface NotificationDeliveryRecordRow {
  id: string;
  notificationEventId: string;
  recipientUserId: string;
  channel: "in_app" | "email" | "sms";
  status: "pending" | "sent" | "failed" | "read";
  sentAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export async function findEventBySource(
  sourceType: string,
  sourceId: string | null,
  eventType: string,
): Promise<NotificationEventRow | null> {
  const db = getDatabaseClient();
  const conditions = [
    eq(schema.notificationEvent.sourceType, sourceType),
    eq(schema.notificationEvent.eventType, eventType),
  ];
  conditions.push(
    sourceId
      ? eq(schema.notificationEvent.sourceId, sourceId)
      : isNull(schema.notificationEvent.sourceId),
  );
  const [row] = await db
    .select()
    .from(schema.notificationEvent)
    .where(and(...conditions))
    .limit(1);
  return row ?? null;
}

export async function insertEvent(input: {
  schoolId: string;
  branchId?: string | undefined;
  sourceModule: string;
  sourceType: string;
  sourceId?: string | undefined;
  eventType: string;
  templateKey?: string | undefined;
  payload: Record<string, unknown>;
  createdBy: string;
}): Promise<NotificationEventRow> {
  const db = getDatabaseClient();
  const [row] = await db.insert(schema.notificationEvent).values(input).returning();
  if (!row) throw new Error("Failed to create notification event - no row returned.");
  return row;
}

export async function insertDeliveryRecordsIgnoringDuplicates(
  entries: Array<{
    notificationEventId: string;
    recipientUserId: string;
    channel: "in_app" | "email" | "sms";
  }>,
): Promise<NotificationDeliveryRecordRow[]> {
  if (entries.length === 0) return [];
  const db = getDatabaseClient();
  return db
    .insert(schema.notificationDeliveryRecord)
    .values(entries.map((e) => ({ ...e, status: "sent" as const, sentAt: new Date() })))
    .onConflictDoNothing()
    .returning();
}

export async function listDeliveryRecordsForRecipient(
  recipientUserId: string,
  unreadOnly: boolean,
  page: number,
  pageSize: number,
): Promise<{
  rows: Array<NotificationDeliveryRecordRow & { event: NotificationEventRow }>;
  total: number;
}> {
  const db = getDatabaseClient();
  const conditions: SQL[] = [
    eq(schema.notificationDeliveryRecord.recipientUserId, recipientUserId),
  ];
  if (unreadOnly) {
    conditions.push(sqlOp`${schema.notificationDeliveryRecord.status} != 'read'`);
  }
  const whereClause = and(...conditions);

  const [rows, totalResult] = await Promise.all([
    db
      .select({
        id: schema.notificationDeliveryRecord.id,
        notificationEventId: schema.notificationDeliveryRecord.notificationEventId,
        recipientUserId: schema.notificationDeliveryRecord.recipientUserId,
        channel: schema.notificationDeliveryRecord.channel,
        status: schema.notificationDeliveryRecord.status,
        sentAt: schema.notificationDeliveryRecord.sentAt,
        readAt: schema.notificationDeliveryRecord.readAt,
        createdAt: schema.notificationDeliveryRecord.createdAt,
        updatedAt: schema.notificationDeliveryRecord.updatedAt,
        event: {
          id: schema.notificationEvent.id,
          schoolId: schema.notificationEvent.schoolId,
          branchId: schema.notificationEvent.branchId,
          sourceModule: schema.notificationEvent.sourceModule,
          sourceType: schema.notificationEvent.sourceType,
          sourceId: schema.notificationEvent.sourceId,
          eventType: schema.notificationEvent.eventType,
          templateKey: schema.notificationEvent.templateKey,
          payload: schema.notificationEvent.payload,
          createdAt: schema.notificationEvent.createdAt,
        },
      })
      .from(schema.notificationDeliveryRecord)
      .innerJoin(
        schema.notificationEvent,
        eq(schema.notificationEvent.id, schema.notificationDeliveryRecord.notificationEventId),
      )
      .where(whereClause)
      .orderBy(desc(schema.notificationDeliveryRecord.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sqlOp<number>`count(*)::int` })
      .from(schema.notificationDeliveryRecord)
      .where(whereClause),
  ]);

  return { rows, total: totalResult[0]?.count ?? 0 };
}

export async function findDeliveryRecordById(
  id: string,
): Promise<NotificationDeliveryRecordRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .select()
    .from(schema.notificationDeliveryRecord)
    .where(eq(schema.notificationDeliveryRecord.id, id))
    .limit(1);
  return row ?? null;
}

export async function markDeliveryRecordRead(
  id: string,
): Promise<NotificationDeliveryRecordRow | null> {
  const db = getDatabaseClient();
  const [row] = await db
    .update(schema.notificationDeliveryRecord)
    .set({ status: "read", readAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.notificationDeliveryRecord.id, id))
    .returning();
  return row ?? null;
}

export async function countUnreadForRecipient(recipientUserId: string): Promise<number> {
  const db = getDatabaseClient();
  const [row] = await db
    .select({ count: sqlOp<number>`count(*)::int` })
    .from(schema.notificationDeliveryRecord)
    .where(
      and(
        eq(schema.notificationDeliveryRecord.recipientUserId, recipientUserId),
        sqlOp`${schema.notificationDeliveryRecord.status} != 'read'`,
      ),
    );
  return row?.count ?? 0;
}
