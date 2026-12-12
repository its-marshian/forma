import type { Meta, StoryObj } from '@storybook/react';
import { ColorPicker, Gradient, type GradientState } from '@onlook/ui/color-picker';
import { Color } from '@onlook/utility';
import { useState } from 'react';

/** The editor's colour picker (saturation/value square, hue and alpha sliders, HEX/RGB/HSL inputs) and gradient editor. */
const meta = {
    title: 'UI/Color picker',
    parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function SolidDemo() {
    const [color, setColor] = useState(() => Color.from('#e2b55a'));
    return (
        <div className="bg-popover flex flex-col items-center gap-3 rounded-lg border shadow-md">
            <ColorPicker color={color} onChange={setColor} onChangeEnd={setColor} />
            <code className="font-mono text-mini text-foreground-tertiary pb-2">{color.toHex()}</code>
        </div>
    );
}

export const Solid: Story = {
    render: () => <SolidDemo />,
};

function GradientDemo() {
    const [gradient, setGradient] = useState<GradientState>({
        type: 'linear',
        angle: 90,
        stops: [
            { id: '1', color: '#e2b55a', position: 0, opacity: 100 },
            { id: '2', color: '#5a6bd8', position: 100, opacity: 100 },
        ],
    });
    const [selected, setSelected] = useState('1');
    return (
        <div className="bg-popover w-[248px] rounded-lg border py-3 shadow-md">
            <Gradient
                gradient={gradient}
                onGradientChange={setGradient}
                onStopColorChange={(id, color) =>
                    setGradient((g) => ({
                        ...g,
                        stops: g.stops.map((s) => (s.id === id ? { ...s, color: color.toHex() } : s)),
                    }))
                }
                onStopSelect={setSelected}
                selectedStopId={selected}
                showPresets
            />
        </div>
    );
}

export const GradientEditor: Story = {
    name: 'Gradient',
    render: () => <GradientDemo />,
};
