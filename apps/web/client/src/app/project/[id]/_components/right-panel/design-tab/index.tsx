'use client';

import { useEditorEngine } from '@/components/store/editor';
import { displayRadius } from '@/utils/radius';
import { transKeys } from '@/i18n/keys';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Border } from '../../editor-bar/dropdowns/border';
import { BorderColor } from '../../editor-bar/dropdowns/border-color';
import { ColorBackground } from '../../editor-bar/dropdowns/color-background';
import { Display } from '../../editor-bar/dropdowns/display';
import { Height } from '../../editor-bar/dropdowns/height';
import { Margin } from '../../editor-bar/dropdowns/margin';
import { Padding } from '../../editor-bar/dropdowns/padding';
import { Radius } from '../../editor-bar/dropdowns/radius';
import { Width } from '../../editor-bar/dropdowns/width';
import { DeviceSelector } from '../../editor-bar/frame-selected/device-selector';
import { RotateGroup } from '../../editor-bar/frame-selected/rotate-group';
import { ThemeGroup } from '../../editor-bar/frame-selected/theme-group';
import { WindowActionsGroup } from '../../editor-bar/frame-selected/window-actions-group';
import { DropdownManagerProvider } from '../../editor-bar/hooks/use-dropdown-manager';
import { isTextSelection } from '../../editor-bar/index';
import { InputImage } from '../../editor-bar/inputs/input-image';
import { AdvancedTypography } from '../../editor-bar/text-inputs/advanced-typography';
import { FontFamilySelector } from '../../editor-bar/text-inputs/font/font-family-selector';
import { FontSizeSelector } from '../../editor-bar/text-inputs/font/font-size';
import { FontWeightSelector } from '../../editor-bar/text-inputs/font/font-weight';
import { TextAlignSelector } from '../../editor-bar/text-inputs/text-align';
import { TextColor } from '../../editor-bar/text-inputs/text-color';
import { AlignmentGrid } from './alignment-grid';
import { alignmentStyles, isFlex, rotationFromTransform } from './layout-helpers';
import { NumberField } from './number-field';

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-2.5 border-b border-border px-3 py-3.5">
            <h3 className="text-mini font-semibold text-foreground-primary">{title}</h3>
            {children}
        </section>
    );
}

function Row({ label, children }: { label?: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-1.5">
            {label && <span className="text-micro text-foreground-tertiary">{label}</span>}
            <div className="flex flex-wrap items-center gap-1">{children}</div>
        </div>
    );
}

const px = (value: unknown): number | undefined => {
    const n = parseFloat(String(value ?? ''));
    return Number.isNaN(n) ? undefined : n;
};

const FrameProperties = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const frameData = editorEngine.frames.selected[0];
    if (!frameData) return null;

    return (
        <Section title={t(transKeys.editor.properties.frame)}>
            <Row label={t(transKeys.editor.properties.device)}>
                <DeviceSelector />
                <RotateGroup frameData={frameData} />
            </Row>
            <Row>
                <ThemeGroup frameData={frameData} />
                <WindowActionsGroup frameData={frameData} />
            </Row>
        </Section>
    );
});

const ElementProperties = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const selected = editorEngine.elements.selected;
    const selectedStyle = editorEngine.style.selectedStyle;
    const computed = selectedStyle?.styles.computed ?? {};
    const isText = isTextSelection(selected);
    const element = selected[0];

    const rect = selectedStyle?.rect;
    const parentRect = selectedStyle?.parentRect;
    const isAbsolute = computed.position === 'absolute' || computed.position === 'fixed';
    const x = rect && parentRect?.left !== undefined ? rect.left - parentRect.left : undefined;
    const y = rect && parentRect?.top !== undefined ? rect.top - parentRect.top : undefined;
    const opacity = px(computed.opacity);
    const radius = displayRadius(computed.borderRadius);
    const rotation = rotationFromTransform(computed.transform);
    const flex = isFlex(computed.display);
    const gap = px(computed.gap ?? computed.columnGap);
    const paddings = [computed.paddingTop, computed.paddingRight, computed.paddingBottom, computed.paddingLeft].map(px);
    // One number when all four sides match; mixed sides stay in the Padding dropdown.
    const padding = paddings.every((p) => p === paddings[0]) ? paddings[0] : undefined;

    const moveBy = (prop: 'left' | 'top', current: number | undefined, next: number) => {
        if (current === undefined) return;
        const base = px(computed[prop]) ?? 0;
        editorEngine.style.update(prop, `${Math.round(base + next - current)}px`);
    };

    return (
        <>
            <div className="flex h-10 items-center border-b border-border px-3">
                <span className="truncate text-mini font-semibold text-foreground-primary">
                    {isText ? t(transKeys.editor.properties.text) : element?.nativeName ? element.nativeName : `<${element?.tagName.toLowerCase() ?? 'div'}>`}
                </span>
            </div>

            <Section title={t(transKeys.editor.properties.position)}>
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberField
                        label="X"
                        value={x}
                        disabled={!isAbsolute}
                        title={isAbsolute ? undefined : t(transKeys.editor.properties.positionHint)}
                        onCommit={(v) => moveBy('left', x, v)}
                    />
                    <NumberField
                        label="Y"
                        value={y}
                        disabled={!isAbsolute}
                        title={isAbsolute ? undefined : t(transKeys.editor.properties.positionHint)}
                        onCommit={(v) => moveBy('top', y, v)}
                    />
                </div>
                {!isAbsolute && (
                    <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.properties.positionHint)}</p>
                )}
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberField
                        label={<span aria-hidden>↻</span>}
                        title={t(transKeys.editor.properties.rotation)}
                        value={rotation}
                        suffix="°"
                        min={-360}
                        max={360}
                        onCommit={(v) => editorEngine.style.update('transform', v === 0 ? 'none' : `rotate(${v}deg)`)}
                    />
                </div>
            </Section>

            <Section title={t(transKeys.editor.properties.layout)}>
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberField
                        label="W"
                        value={rect?.width}
                        min={0}
                        onCommit={(v) => editorEngine.style.update('width', `${v}px`)}
                    />
                    <NumberField
                        label="H"
                        value={rect?.height}
                        min={0}
                        onCommit={(v) => editorEngine.style.update('height', `${v}px`)}
                    />
                </div>
                <Row label={t(transKeys.editor.properties.resizing)}>
                    <Width />
                    <Height />
                </Row>
                <Row label={t(transKeys.editor.properties.autoLayout)}>
                    <Display />
                    <Padding />
                    <Margin />
                </Row>
                {flex && (
                    <div className="flex items-start gap-2">
                        <AlignmentGrid
                            direction={computed.flexDirection}
                            justifyContent={computed.justifyContent}
                            alignItems={computed.alignItems}
                            onSelect={(h, v) => {
                                const { justifyContent, alignItems } = alignmentStyles(computed.flexDirection, h, v);
                                // The code writer takes CSS property names, not camelCase.
                                editorEngine.style.updateMultiple({ 'justify-content': justifyContent, 'align-items': alignItems });
                            }}
                        />
                        <div className="grid min-w-0 flex-1 gap-1.5">
                            <NumberField
                                label={t(transKeys.editor.properties.gap)}
                                value={gap}
                                min={0}
                                onCommit={(v) => editorEngine.style.update('gap', `${v}px`)}
                            />
                            <NumberField
                                label={t(transKeys.editor.properties.padding)}
                                value={padding}
                                min={0}
                                onCommit={(v) => editorEngine.style.update('padding', `${v}px`)}
                            />
                        </div>
                    </div>
                )}
            </Section>

            <Section title={t(transKeys.editor.properties.appearance)}>
                <div className="grid grid-cols-2 gap-1.5">
                    <NumberField
                        label={t(transKeys.editor.properties.opacity)}
                        value={opacity === undefined ? undefined : opacity * 100}
                        suffix="%"
                        min={0}
                        max={100}
                        onCommit={(v) => editorEngine.style.update('opacity', String(v / 100))}
                    />
                    <NumberField
                        label={t(transKeys.editor.properties.radius)}
                        value={radius}
                        min={0}
                        onCommit={(v) => editorEngine.style.update('border-radius', `${v}px`)}
                    />
                </div>
                <Row>
                    <Radius />
                </Row>
            </Section>

            <Section title={t(transKeys.editor.properties.fill)}>
                <Row>
                    <ColorBackground />
                    {!isText && <InputImage />}
                </Row>
            </Section>

            <Section title={t(transKeys.editor.properties.stroke)}>
                <Row>
                    <Border />
                    <BorderColor />
                </Row>
            </Section>

            <Section title={t(transKeys.editor.properties.typography)}>
                <Row>
                    <FontFamilySelector />
                </Row>
                <Row>
                    <FontWeightSelector />
                    <FontSizeSelector />
                </Row>
                <Row>
                    <TextColor />
                    <TextAlignSelector />
                    <AdvancedTypography />
                </Row>
            </Section>
        </>
    );
});

/** Figma-style properties for the selected element (or frame), in the Design workspace's right panel. */
export const DesignTab = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const hasElement = editorEngine.elements.selected.length > 0;
    const hasFrame = editorEngine.frames.selected.length > 0;

    return (
        <DropdownManagerProvider>
            {hasElement ? (
                <ElementProperties />
            ) : hasFrame ? (
                <FrameProperties />
            ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 px-8 text-center">
                    <p className="text-mini font-medium text-foreground-secondary">
                        {t(transKeys.editor.properties.emptyTitle)}
                    </p>
                    <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.properties.emptyDescription)}</p>
                </div>
            )}
        </DropdownManagerProvider>
    );
});
