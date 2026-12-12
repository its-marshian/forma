import { describe, expect, it } from 'bun:test';
import { SerialQueue } from '../../src/utils/serial-queue';

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('SerialQueue', () => {
    it('runs overlapping read-modify-write tasks one after another', async () => {
        // Two edits started together, like two quick style changes on one file.
        let file = 'a';
        const queue = new SerialQueue();
        const edit = (suffix: string) =>
            queue.run(async () => {
                const read = file;
                await tick();
                file = read + suffix;
                return file;
            });
        const results = await Promise.all([edit('+opacity'), edit('+radius')]);
        expect(file).toBe('a+opacity+radius');
        expect(results).toEqual(['a+opacity', 'a+opacity+radius']);
    });

    it('keeps going after a task fails, and reports the failure to its caller', async () => {
        const queue = new SerialQueue();
        const order: string[] = [];
        const failing = queue.run(async () => {
            order.push('first');
            throw new Error('boom');
        });
        const next = queue.run(async () => {
            order.push('second');
            return 2;
        });
        await expect(failing).rejects.toThrow('boom');
        expect(await next).toBe(2);
        expect(order).toEqual(['first', 'second']);
    });
});
