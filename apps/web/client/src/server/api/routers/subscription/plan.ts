import { subscriptions, type DrizzleDb } from '@onlook/db';
import { ProductType, SubscriptionStatus } from '@onlook/stripe';
import { TRPCError } from '@trpc/server';
import { and, eq } from 'drizzle-orm';

/** Whether the user has an active Pro subscription. */
export async function isProUser(db: DrizzleDb, userId: string): Promise<boolean> {
    const subscription = await db.query.subscriptions.findFirst({
        where: and(eq(subscriptions.userId, userId), eq(subscriptions.status, SubscriptionStatus.ACTIVE)),
        with: { product: true },
    });
    return subscription?.product.type === ProductType.PRO;
}

/** Refuse a Pro feature to anyone without an active Pro subscription. */
export async function assertProUser(db: DrizzleDb, userId: string, feature: string): Promise<void> {
    if (!(await isProUser(db, userId))) {
        throw new TRPCError({ code: 'FORBIDDEN', message: `${feature} is part of Pro` });
    }
}
