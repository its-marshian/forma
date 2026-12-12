/**
 * latheai.app on Cloudflare: this Worker sends every request to one container running the Next.js
 * app (the root Dockerfile). The container starts on the first request and stops after a quiet
 * spell, so an idle app costs nothing.
 *
 * The Worker's variables and secrets become the container's environment.
 */
import { DurableObject } from 'cloudflare:workers';

const PORT = 3000;
/** How long the container stays up without requests. Longer means fewer slow first loads. */
const SLEEP_AFTER_MS = 20 * 60 * 1000;
const START_TIMEOUT_MS = 90 * 1000;
/** Label on a running container that says which variables it was started with. */
const ENV_LABEL = 'env-hash';

interface Env {
    APP: DurableObjectNamespace<AppContainer>;
}

export class AppContainer extends DurableObject<Env> {
    private ready?: Promise<void>;

    async fetch(request: Request): Promise<Response> {
        const container = this.ctx.container!;
        // Checked once per Worker version (a deploy restarts this object), and again after a stop.
        if (!container.running) this.ready = undefined;
        this.ready ??= this.start().catch((error: unknown) => {
            this.ready = undefined;
            throw error;
        });
        try {
            await this.ready;
        } catch (error) {
            console.error('App container did not start', error);
            return new Response('Lathe is starting. Please reload in a moment.', {
                status: 503,
                headers: { 'retry-after': '10' },
            });
        }

        const url = new URL(request.url);
        const publicHost = url.host;
        url.protocol = 'http:';
        url.host = 'container';
        const forwarded = new Request(url, request);
        forwarded.headers.set('host', publicHost);
        forwarded.headers.set('x-forwarded-host', publicHost);
        forwarded.headers.set('x-forwarded-proto', 'https');
        // Cloudflare's own value: whatever the visitor sent cannot be trusted.
        forwarded.headers.set('x-forwarded-for', request.headers.get('cf-connecting-ip') ?? '');
        return container.getTcpPort(PORT).fetch(forwarded);
    }

    /** Starts the container, replacing one left over from an earlier image or earlier secrets. */
    private async start(): Promise<void> {
        const container = this.ctx.container!;
        const image = container.images.app!;
        const env = Object.fromEntries(
            Object.entries(this.env as unknown as Record<string, unknown>)
                .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
                .sort(([a], [b]) => a.localeCompare(b)),
        );
        const envHash = await hash(JSON.stringify(env));

        if (container.running) {
            const info = await container.inspect();
            // `image` is empty while a container is still starting.
            const outdated =
                !!info?.image && (info.image !== image || info.labels[ENV_LABEL] !== envHash);
            if (outdated) {
                // Ask it to finish, then stop it.
                const exited = container.monitor().catch(() => undefined);
                container.signal(15);
                await Promise.race([exited, scheduler.wait(20_000)]);
                if (container.running) await container.destroy();
            }
        }

        if (!container.running) {
            container.start({
                image,
                instance: 'standard-1',
                enableInternet: true,
                env,
                labels: { [ENV_LABEL]: envHash },
            });
        }
        this.ctx.waitUntil(
            container.monitor().then(
                () => console.log('App container exited'),
                (error: unknown) => console.error('App container failed', error),
            ),
        );
        await container.setInactivityTimeout(SLEEP_AFTER_MS);
        await this.waitForServer();
    }

    private async waitForServer(): Promise<void> {
        const port = this.ctx.container!.getTcpPort(PORT);
        const deadline = Date.now() + START_TIMEOUT_MS;
        let lastError: unknown;
        while (Date.now() < deadline) {
            try {
                // A static file: any answer means the server is listening.
                const response = await port.fetch('http://container/favicon.ico', {
                    signal: AbortSignal.timeout(2000),
                });
                await response.body?.cancel();
                return;
            } catch (error) {
                lastError = error;
                await scheduler.wait(300);
            }
        }
        throw new Error(`No answer on port ${PORT}: ${String(lastError)}`);
    }
}

async function hash(text: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)]
        .slice(0, 8)
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
}

export default {
    fetch(request: Request, env: Env): Response | Promise<Response> {
        const url = new URL(request.url);
        if (url.hostname.startsWith('www.')) {
            url.hostname = url.hostname.slice(4);
            return Response.redirect(url.toString(), 308);
        }
        return env.APP.getByName('app').fetch(request);
    },
};
