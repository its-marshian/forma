import type { Meta, StoryObj } from '@storybook/react';

/** Design tokens from `@onlook/ui/globals.css` and `tailwind.config.ts`. Switch Theme in the toolbar to compare. */
const meta = {
    title: 'UI/Foundations',
    parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const SURFACES = [
    ['background', 'Page'],
    ['background-primary', 'Panel'],
    ['background-secondary', 'Raised'],
    ['background-tertiary', 'Control'],
    ['background-hover', 'Hover'],
    ['card', 'Card'],
    ['popover', 'Popover'],
    ['muted', 'Muted'],
] as const;

const TEXT = [
    ['foreground-primary', 'Primary text'],
    ['foreground-secondary', 'Secondary text'],
    ['foreground-tertiary', 'Tertiary text'],
    ['foreground-disabled', 'Disabled text'],
    ['muted-foreground', 'Muted text'],
] as const;

const ACCENTS = [
    ['primary', 'Straw (primary)'],
    ['ring', 'Focus ring'],
    ['destructive', 'Destructive'],
    ['border', 'Border'],
    ['input', 'Input border'],
] as const;

function Swatch({ token, label }: { token: string; label: string }) {
    return (
        <div className="flex flex-col gap-1.5">
            <div
                className="h-14 w-full rounded-lg border"
                style={{ background: `hsl(var(--${token}))` }}
            />
            <div className="text-small text-foreground-primary">{label}</div>
            <code className="font-mono text-mini text-foreground-tertiary">--{token}</code>
        </div>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="flex flex-col gap-3">
            <h2 className="font-display text-title3 text-foreground-primary">{title}</h2>
            {children}
        </section>
    );
}

export const Colors: Story = {
    render: () => (
        <div className="flex max-w-4xl flex-col gap-8">
            <Section title="Surfaces">
                <div className="grid grid-cols-4 gap-4">
                    {SURFACES.map(([token, label]) => (
                        <Swatch key={token} token={token} label={label} />
                    ))}
                </div>
            </Section>
            <Section title="Accents and lines">
                <div className="grid grid-cols-5 gap-4">
                    {ACCENTS.map(([token, label]) => (
                        <Swatch key={token} token={token} label={label} />
                    ))}
                </div>
            </Section>
            <Section title="Text on the page background">
                <div className="flex flex-col gap-2 rounded-lg border p-4">
                    {TEXT.map(([token, label]) => (
                        <div key={token} className="flex items-baseline justify-between gap-4">
                            <span className="text-regular" style={{ color: `hsl(var(--${token}))` }}>
                                {label}
                            </span>
                            <code className="font-mono text-mini text-foreground-tertiary">--{token}</code>
                        </div>
                    ))}
                </div>
            </Section>
            <Section title="Temper band">
                <div className="bg-temper h-3 w-full rounded-full" />
                <p className="text-small text-foreground-secondary">
                    Reserved for signature moments (brand mark, celebrations), never for regular UI states.
                </p>
            </Section>
        </div>
    ),
};

const TYPE_SCALE = [
    'title1',
    'title2',
    'title3',
    'largePlus',
    'large',
    'regularPlus',
    'regular',
    'smallPlus',
    'small',
    'miniPlus',
    'mini',
    'microPlus',
    'micro',
] as const;

const TYPE_CLASS: Record<(typeof TYPE_SCALE)[number], string> = {
    title1: 'text-title1',
    title2: 'text-title2',
    title3: 'text-title3',
    largePlus: 'text-large-plus',
    large: 'text-large',
    regularPlus: 'text-regular-plus',
    regular: 'text-regular',
    smallPlus: 'text-small-plus',
    small: 'text-small',
    miniPlus: 'text-mini-plus',
    mini: 'text-mini',
    microPlus: 'text-micro-plus',
    micro: 'text-micro',
};

export const Typography: Story = {
    render: () => (
        <div className="flex max-w-4xl flex-col gap-8">
            <Section title="Families">
                <div className="flex flex-col gap-3 rounded-lg border p-4">
                    <p className="font-display text-title2">Archivo Expanded — headlines (font-display)</p>
                    <p className="font-sans text-large">Archivo — interface text (font-sans)</p>
                    <p className="font-mono text-regular">JetBrains Mono — values, code, shortcuts (font-mono)</p>
                </div>
            </Section>
            <Section title="Scale">
                <p className="text-small text-foreground-secondary">
                    Tailwind v4 turns the config keys into kebab-case: write text-small-plus, not text-smallPlus.
                </p>
                <div className="flex flex-col divide-y rounded-lg border">
                    {TYPE_SCALE.map((name) => (
                        <div key={name} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
                            <span className={TYPE_CLASS[name]}>Ship the site you designed</span>
                            <code className="font-mono text-mini text-foreground-tertiary">
                                {TYPE_CLASS[name]}
                            </code>
                        </div>
                    ))}
                </div>
            </Section>
        </div>
    ),
};

const RADII = ['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-full'] as const;
const SHADOWS = ['shadow-xs', 'shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl'] as const;

export const RadiusAndShadow: Story = {
    name: 'Radius and shadow',
    render: () => (
        <div className="flex max-w-4xl flex-col gap-8">
            <Section title="Radius">
                <p className="text-small text-foreground-secondary">
                    Controls use rounded-lg, menu items rounded-md, dialogs rounded-2xl.
                </p>
                <div className="grid grid-cols-6 gap-4">
                    {RADII.map((radius) => (
                        <div key={radius} className="flex flex-col items-center gap-2">
                            <div className={`bg-background-tertiary size-16 border ${radius}`} />
                            <code className="font-mono text-mini text-foreground-tertiary">{radius}</code>
                        </div>
                    ))}
                </div>
            </Section>
            <Section title="Shadow">
                <div className="grid grid-cols-5 gap-6 p-4">
                    {SHADOWS.map((shadow) => (
                        <div key={shadow} className="flex flex-col items-center gap-2">
                            <div className={`bg-popover size-16 rounded-lg border ${shadow}`} />
                            <code className="font-mono text-mini text-foreground-tertiary">{shadow}</code>
                        </div>
                    ))}
                </div>
            </Section>
        </div>
    ),
};
