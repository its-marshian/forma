import { relations } from 'drizzle-orm';
import { index, integer, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { users } from '../user';

/**
 * Tokens used by each AI request (one user message can make several: the agent's tool calls run in
 * the browser and continue in new requests). For measuring cost per user and pricing plans; the
 * message limits themselves are counted in `usage_records`.
 */
export const aiUsageRecords = pgTable('ai_usage_records', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    /** Not a foreign key: usage stays countable after a project is deleted. */
    projectId: uuid('project_id'),
    /** The user message the request belongs to (same as `usage_records.trace_id`). */
    traceId: varchar('trace_id', { length: 255 }),
    chatType: varchar('chat_type', { length: 32 }).notNull(),
    model: varchar('model', { length: 128 }).notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    cachedInputTokens: integer('cached_input_tokens').notNull().default(0),
    reasoningTokens: integer('reasoning_tokens').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index('ai_usage_records_user_time_idx').on(table.userId, table.createdAt),
]).enableRLS();

export const aiUsageRelations = relations(aiUsageRecords, ({ one }) => ({
    user: one(users, {
        fields: [aiUsageRecords.userId],
        references: [users.id],
    }),
}));

export type AiUsageRecord = typeof aiUsageRecords.$inferSelect;
export type NewAiUsageRecord = typeof aiUsageRecords.$inferInsert;
