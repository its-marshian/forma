import type { Meta, StoryObj } from '@storybook/react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@onlook/ui/alert-dialog';
import { Button } from '@onlook/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@onlook/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
} from '@onlook/ui/dropdown-menu';
import { Input } from '@onlook/ui/input';
import { Label } from '@onlook/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@onlook/ui/popover';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@onlook/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';

/** Things that float above the page: modals, sheets, menus, popovers and tooltips. */
const meta = {
    title: 'UI/Overlays',
    parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ModalDialog: Story = {
    name: 'Dialog',
    render: () => (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline">Rename project</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rename project</DialogTitle>
                    <DialogDescription>This changes the name on your dashboard only.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="project-name">Project name</Label>
                    <Input id="project-name" defaultValue="Mama's Kitchen" />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="ghost">Cancel</Button>
                    </DialogClose>
                    <Button>Save</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    ),
};

export const Confirm: Story = {
    name: 'Alert dialog',
    render: () => (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="destructive">Delete project</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete this project?</AlertDialogTitle>
                    <AlertDialogDescription>
                        The site goes offline and the code is removed. This can't be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction>Delete</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    ),
};

export const SidePanel: Story = {
    name: 'Sheet',
    render: () => (
        <div className="flex gap-2">
            {(['right', 'left', 'bottom'] as const).map((side) => (
                <Sheet key={side}>
                    <SheetTrigger asChild>
                        <Button variant="outline">Open {side}</Button>
                    </SheetTrigger>
                    <SheetContent side={side}>
                        <SheetHeader>
                            <SheetTitle>Site settings</SheetTitle>
                            <SheetDescription>Name, address and search preview.</SheetDescription>
                        </SheetHeader>
                        <div className="flex flex-col gap-2 px-4">
                            <Label htmlFor={`sheet-${side}`}>Site name</Label>
                            <Input id={`sheet-${side}`} defaultValue="Mama's Kitchen" />
                        </div>
                        <SheetFooter>
                            <Button>Save</Button>
                        </SheetFooter>
                    </SheetContent>
                </Sheet>
            ))}
        </div>
    ),
};

export const Menu: Story = {
    name: 'Dropdown menu',
    render: () => (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline">Project</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>Mama's Kitchen</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                    Rename
                    <DropdownMenuShortcut>F2</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem>
                    Duplicate
                    <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem>Download code</DropdownMenuItem>
                <DropdownMenuCheckboxItem checked>Show in dashboard</DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    ),
};

export const Floating: Story = {
    name: 'Popover',
    render: () => (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline">Spacing</Button>
            </PopoverTrigger>
            <PopoverContent className="w-64">
                <div className="flex flex-col gap-3">
                    <p className="text-small font-medium">Padding</p>
                    <div className="grid grid-cols-2 gap-2">
                        <Input aria-label="Top" defaultValue="24" />
                        <Input aria-label="Bottom" defaultValue="24" />
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    ),
};

export const Hint: Story = {
    name: 'Tooltip',
    render: () => (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button variant="ghost">Hover me</Button>
            </TooltipTrigger>
            <TooltipContent>Undo (⌘Z)</TooltipContent>
        </Tooltip>
    ),
};
