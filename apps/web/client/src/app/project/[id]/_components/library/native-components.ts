import type { SectionNode } from './sections';

/**
 * Building blocks for mobile (Expo) apps. Web sections use HTML and would break in React Native,
 * so mobile projects get these instead: React Native components styled with NativeWind classes.
 * Dropped on a screen they are inserted and written to code, with their `react-native` imports.
 *
 * The placeholder copy is app content, not editor UI text.
 */
export type NativeComponentId = 'heading' | 'text' | 'button' | 'image' | 'input' | 'box' | 'card';

const n = (tag: string, className: string, content?: string | SectionNode[], attrs?: Record<string, string>): SectionNode => ({
    tag,
    className,
    attrs,
    ...(typeof content === 'string' ? { text: content } : content ? { children: content } : {}),
});

export const NATIVE_COMPONENTS: Record<NativeComponentId, SectionNode> = {
    heading: n('Text', 'text-3xl font-bold text-slate-900', 'Heading'),
    text: n('Text', 'text-base leading-6 text-slate-600', 'Write something here.'),
    button: n('Pressable', 'items-center rounded-xl bg-slate-900 px-5 py-3', [
        n('Text', 'text-base font-semibold text-white', 'Continue'),
    ]),
    image: n('Image', 'h-48 w-full rounded-2xl', undefined, { src: 'https://picsum.photos/800/600' }),
    input: n('TextInput', 'rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900', undefined, {
        placeholder: 'Type here',
    }),
    box: n('View', 'h-24 w-full rounded-2xl bg-slate-100'),
    card: n('View', 'w-full rounded-2xl border border-slate-200 bg-white p-5', [
        n('Text', 'text-lg font-semibold text-slate-900', 'Card title'),
        n('Text', 'mt-1 text-sm text-slate-600', 'A short description of this card.'),
    ]),
};

export const NATIVE_COMPONENT_IDS = Object.keys(NATIVE_COMPONENTS) as NativeComponentId[];

export const NATIVE_DRAG_TYPE = 'application/x-lathe-native';
