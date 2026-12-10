import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { users } from '../user';

/**
 * Time a sandbox ran because someone had its project open in the editor: one row per session,
 * extended by the editor's heartbeat. Sandboxes keep running a little after the editor closes
 * (Daytona's auto-stop), which reports add per session rather than storing it.
 */
export const sandboxUsageRecords = pgTable('sandbox_usage_records', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    /** Not a foreign key: usage stays countable after a project is deleted. */
    projectId: uuid('project_id'),
    sandboxId: varchar('sandbox_id', { length: 255 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
}, (table) => [
    index('sandbox_usage_records_user_time_idx').on(table.userId, table.startedAt),
    index('sandbox_usage_records_sandbox_seen_idx').on(table.sandboxId, table.lastSeenAt),
]).enableRLS();

export const sandboxUsageRelations = relations(sandboxUsageRecords, ({ one }) => ({
    user: one(users, {
        fields: [sandboxUsageRecords.userId],
        references: [users.id],
    }),
}));

export type SandboxUsageRecord = typeof sandboxUsageRecords.$inferSelect;
