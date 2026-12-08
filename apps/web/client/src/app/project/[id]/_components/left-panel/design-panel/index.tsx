import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { LeftPanelTabValue } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BranchDisplay } from '../../top-bar/branch';
import { LibraryPanel } from '../../library';
import { ProjectBreadcrumb } from '../../top-bar/project-breadcrumb';
import { WorkspaceSwitch } from '../../top-bar/mode-toggle';
import { BranchesTab } from './branches-tab';
import { BrandTab } from './brand-tab';
import { HelpButton } from './help-button';
import { ImagesTab } from './image-tab';
import { LayersTab } from './layers-tab';
import { PagesTab } from './page-tab';
import { ZoomControls } from './zoom-controls';

/** Rail width + docked panel width; the canvas fits frames inside what is left. */
export const LEFT_RAIL_WIDTH = 56;
export const LEFT_PANEL_WIDTH = 256;

type Translate = ReturnType<typeof useTranslations>;

const tabs: { value: LeftPanelTabValue; icon: ReactNode; label: (t: Translate) => string }[] = [
    {
        value: LeftPanelTabValue.LAYERS,
        icon: <Icons.Layers className="h-4 w-4" />,
        label: (t) => t(transKeys.editor.panels.layers.tabs.layers),
    },
    {
        value: LeftPanelTabValue.COMPONENTS,
        icon: <Icons.Component className="h-4 w-4" />,
        label: (t) => t(transKeys.editor.library.tab),
    },
    {
        value: LeftPanelTabValue.IMAGES,
        icon: <Icons.Image className="h-4 w-4" />,
        label: (t) => t(transKeys.editor.panels.layers.tabs.images),
    },
    {
        value: LeftPanelTabValue.BRAND,
        icon: <Icons.Brand className="h-4 w-4" />,
        label: (t) => t(transKeys.editor.panels.layers.tabs.brand),
    },
    {
        value: LeftPanelTabValue.BRANCHES,
        icon: <Icons.Branch className="h-4 w-4" />,
        label: (t) => t(transKeys.editor.panels.layers.tabs.branches),
    },
];

/**
 * Figma-style left side: an icon rail, and a docked panel with the project, its pages and its
 * layers. Clicking the open tab again collapses the panel.
 */
export const DesignPanel = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const selectedTab = editorEngine.state.leftPanelTab;
    // Pages used to be a tab of their own; they now sit above the layers.
    const openTab = selectedTab === LeftPanelTabValue.PAGES ? LeftPanelTabValue.LAYERS : selectedTab;

    const handleClick = (tab: LeftPanelTabValue) => {
        editorEngine.state.leftPanelTab = openTab === tab ? null : tab;
    };

    return (
        <div className="flex h-full">
            <div
                className="flex h-full flex-col items-center gap-1 border-r border-border bg-background-onlook py-2"
                style={{ width: LEFT_RAIL_WIDTH }}
            >
                <span aria-hidden className="bg-temper mb-2 h-7 w-7 rounded-md" />
                {tabs.map((tab) => {
                    const active = openTab === tab.value;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleClick(tab.value)}
                            className={cn(
                                'flex h-12 w-12 flex-col items-center justify-center gap-1 rounded-lg transition-colors duration-150 ease-soft',
                                active
                                    ? 'bg-background-active text-foreground-primary [&_svg]:text-straw-400'
                                    : 'text-foreground-tertiary hover:bg-background-hover hover:text-foreground-primary',
                            )}
                        >
                            {tab.icon}
                            <span className="text-[10px] leading-none font-medium">{tab.label(t)}</span>
                        </button>
                    );
                })}
                <div className="mt-auto flex flex-col items-center">
                    <ZoomControls />
                    <HelpButton />
                </div>
            </div>

            {openTab && (
                <div
                    className="flex h-full flex-col border-r border-border bg-background-secondary"
                    style={{ width: LEFT_PANEL_WIDTH }}
                >
                    <div className="flex flex-col gap-2 border-b border-border px-2 pt-2 pb-3">
                        <div className="flex items-center justify-between gap-1">
                            <ProjectBreadcrumb />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        onClick={() => (editorEngine.state.leftPanelTab = null)}
                                        aria-label={t(transKeys.editor.panels.collapse)}
                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-foreground-tertiary transition-colors hover:bg-background-hover hover:text-foreground-primary"
                                    >
                                        <Icons.SidebarLeftCollapse className="h-3.5 w-3.5" />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" hideArrow>
                                    {t(transKeys.editor.panels.collapse)}
                                </TooltipContent>
                            </Tooltip>
                        </div>
                        <div className="pl-2">
                            <BranchDisplay />
                        </div>
                        <WorkspaceSwitch fullWidth />
                    </div>

                    <div className="min-h-0 flex-1">
                        {openTab === LeftPanelTabValue.LAYERS && (
                            <div className="flex h-full flex-col">
                                <div className="max-h-[38%] min-h-[120px] shrink-0 overflow-hidden border-b border-border">
                                    <PagesTab />
                                </div>
                                <div className="min-h-0 flex-1 overflow-hidden">
                                    <LayersTab />
                                </div>
                            </div>
                        )}
                        {openTab === LeftPanelTabValue.COMPONENTS && <LibraryPanel />}
                        {openTab === LeftPanelTabValue.BRAND && <BrandTab />}
                        {openTab === LeftPanelTabValue.IMAGES && <ImagesTab />}
                        {openTab === LeftPanelTabValue.BRANCHES && <BranchesTab />}
                    </div>
                </div>
            )}
        </div>
    );
});
