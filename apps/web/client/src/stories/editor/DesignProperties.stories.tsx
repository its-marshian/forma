import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { AlignmentGrid } from '@/app/project/[id]/_components/right-panel/design-tab/alignment-grid';
import { alignmentStyles, type Edge } from '@/app/project/[id]/_components/right-panel/design-tab/layout-helpers';
import { NumberField } from '@/app/project/[id]/_components/right-panel/design-tab/number-field';

const meta: Meta = {
    title: 'Editor/Design properties',
    parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj;

/** The auto-layout controls: pick a cell to move the children; gap and padding are numbers. */
export const AutoLayout: Story = {
    render: function Render() {
        const [direction, setDirection] = useState<'row' | 'column'>('row');
        const [align, setAlign] = useState(alignmentStyles('row', 'start', 'start'));
        const [gap, setGap] = useState(8);
        const [padding, setPadding] = useState(12);
        const [rotation, setRotation] = useState(0);
        const select = (h: Edge, v: Edge) => setAlign(alignmentStyles(direction, h, v));

        return (
            <div className="flex w-[520px] gap-6">
                <div className="flex w-56 flex-col gap-2 rounded-lg border border-border bg-background-primary p-3">
                    <div className="flex items-start gap-2">
                        <AlignmentGrid
                            direction={direction}
                            justifyContent={align.justifyContent}
                            alignItems={align.alignItems}
                            onSelect={select}
                        />
                        <div className="grid min-w-0 flex-1 gap-1.5">
                            <NumberField label="Gap" value={gap} min={0} onCommit={setGap} />
                            <NumberField label="Padding" value={padding} min={0} onCommit={setPadding} />
                        </div>
                    </div>
                    <NumberField
                        label={<span aria-hidden>↻</span>}
                        title="Rotation"
                        value={rotation}
                        suffix="°"
                        min={-360}
                        max={360}
                        onCommit={setRotation}
                    />
                    <button
                        type="button"
                        className="text-mini text-foreground-secondary underline"
                        onClick={() => setDirection(direction === 'row' ? 'column' : 'row')}
                    >
                        Direction: {direction}
                    </button>
                </div>
                <div
                    data-testid="preview"
                    className="flex h-48 flex-1 rounded-lg border border-dashed border-border"
                    style={{ flexDirection: direction, gap, padding, ...align }}
                >
                    {[0, 1, 2].map((i) => (
                        <div
                            key={i}
                            className="size-8 rounded bg-straw-400"
                            style={{ transform: i === 0 ? `rotate(${rotation}deg)` : undefined }}
                        />
                    ))}
                </div>
            </div>
        );
    },
};
