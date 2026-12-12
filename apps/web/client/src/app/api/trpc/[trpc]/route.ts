import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { type NextRequest } from 'next/server';
import { env } from '~/env';
import { appRouter } from '~/server/api/root';
import { createTRPCContext } from '~/server/api/trpc';
import { isJsonRequest, rejectNonJson } from '~/utils/security/csrf';

/**
 * This wraps the `createTRPCContext` helper and provides the required context for the tRPC API when
 * handling a HTTP request (e.g. when you make requests from Client Components).
 */
const createContext = async (req: NextRequest) => {
    return createTRPCContext({
        headers: req.headers,
    });
};

const handler = (req: NextRequest) =>
    fetchRequestHandler({
        endpoint: '/api/trpc',
        req,
        router: appRouter,
        createContext: () => createContext(req),
        onError:
            env.NODE_ENV === 'development'
                ? ({ path, error }) => {
                    console.error(`❌ tRPC failed on ${path ?? '<no-path>'}: ${error.message}`);
                }
                : undefined,
    });

// Mutations are POSTs; only JSON ones are accepted, so other sites (and preview pages) can't
// send them with the user's cookies (`utils/security/csrf.ts`).
const postHandler = (req: NextRequest) => (isJsonRequest(req) ? handler(req) : rejectNonJson());

export { handler as GET, postHandler as POST };
