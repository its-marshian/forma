import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from '@onlook/ui/badge';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from '@onlook/ui/command';
import { Kbd } from '@onlook/ui/kbd';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@onlook/ui/tabs';
import { Toggle } from '@onlook/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@onlook/ui/toggle-group';
import { AlignCenter, AlignLeft, AlignRight, Bold, File, Image, Settings } from 'lucide-react';

/** Switching views and modes, plus small labels. */
const meta = {
    title: 'UI/Navigation and labels',
    parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const TabSet: Story = {
    name: 'Tabs',
    render: () => (
        <Tabs defaultValue="design" className="w-80">
            <TabsList>
                <TabsTrigger value="design">Design</TabsTrigger>
                <TabsTrigger value="chat">Chat</TabsTrigger>
                <TabsTrigger value="code">Code</TabsTrigger>
            </TabsList>
            <TabsContent value="design" className="text-small text-foreground-secondary pt-2">
                Position, layout, fill, stroke and type.
            </TabsContent>
            <TabsContent value="chat" className="text-small text-foreground-secondary pt-2">
                Ask the AI to change anything.
            </TabsContent>
            <TabsContent value="code" className="text-small text-foreground-secondary pt-2">
                The real code behind the page.
            </TabsContent>
        </Tabs>
    ),
};

export const Toggles: Story = {
    name: 'Toggle and toggle group',
    render: () => (
        <div className="flex flex-col items-start gap-4">
            <Toggle aria-label="Bold">
                <Bold />
            </Toggle>
            <ToggleGroup type="single" defaultValue="left" variant="outline" aria-label="Text alignment">
                <ToggleGroupItem value="left" aria-label="Align left">
                    <AlignLeft />
                </ToggleGroupItem>
                <ToggleGroupItem value="center" aria-label="Align center">
                    <AlignCenter />
                </ToggleGroupItem>
                <ToggleGroupItem value="right" aria-label="Align right">
                    <AlignRight />
                </ToggleGroupItem>
            </ToggleGroup>
        </div>
    ),
};

export const Labels: Story = {
    name: 'Badge and kbd',
    render: () => (
        <div className="flex flex-col items-start gap-4">
            <div className="flex gap-2">
                <Badge>Live</Badge>
                <Badge variant="secondary">Draft</Badge>
                <Badge variant="outline">Pro</Badge>
                <Badge variant="destructive">Error</Badge>
            </div>
            <div className="text-small text-foreground-secondary flex items-center gap-1.5">
                Search projects <Kbd>/</Kbd> · Undo <Kbd>⌘</Kbd>
                <Kbd>Z</Kbd>
            </div>
        </div>
    ),
};

export const Palette: Story = {
    name: 'Command palette',
    render: () => (
        <Command className="w-96 rounded-xl border shadow-md">
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Pages">
                    <CommandItem>
                        <File />
                        Home
                    </CommandItem>
                    <CommandItem>
                        <File />
                        Menu
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                <CommandGroup heading="Actions">
                    <CommandItem>
                        <Image />
                        Upload image
                        <CommandShortcut>⌘U</CommandShortcut>
                    </CommandItem>
                    <CommandItem>
                        <Settings />
                        Site settings
                        <CommandShortcut>⌘,</CommandShortcut>
                    </CommandItem>
                </CommandGroup>
            </CommandList>
        </Command>
    ),
};
