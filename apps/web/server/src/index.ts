import { loadAgentConfig } from './agent/config';
import { createServer } from './server';

const config = loadAgentConfig();
const agent = createServer(config);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => {
        void agent.stop().finally(() => process.exit(0));
    });
}

agent.start().catch((error: unknown) => {
    console.error('lathe-agent failed to start', error);
    process.exit(1);
});
