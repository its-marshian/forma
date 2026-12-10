import type { Meta, StoryObj } from '@storybook/react';
import { Checkbox } from '@onlook/ui/checkbox';
import { Input } from '@onlook/ui/input';
import { Label } from '@onlook/ui/label';
import { RadioGroup, RadioGroupItem } from '@onlook/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@onlook/ui/select';
import { Slider } from '@onlook/ui/slider';
import { Switch } from '@onlook/ui/switch';
import { Textarea } from '@onlook/ui/textarea';

/** Text inputs, choices and ranges. Tab through them to see the straw focus ring. */
const meta = {
    title: 'UI/Form controls',
    parameters: { layout: 'centered' },
    decorators: [
        (Story) => (
            <div className="w-80">
                <Story />
            </div>
        ),
    ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextInput: Story = {
    name: 'Input',
    render: () => (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
                <Label htmlFor="site-name">Site name</Label>
                <Input id="site-name" placeholder="Mama's Kitchen" />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="site-url">Address</Label>
                <Input id="site-url" defaultValue="mamas-kitchen.latheai.app" />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="site-invalid">Email</Label>
                <Input id="site-invalid" aria-invalid defaultValue="not-an-email" />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="site-disabled">Disabled</Label>
                <Input id="site-disabled" disabled placeholder="Can't edit this" />
            </div>
        </div>
    ),
};

export const TextArea: Story = {
    name: 'Textarea',
    render: () => (
        <div className="flex flex-col gap-2">
            <Label htmlFor="description">Describe your business</Label>
            <Textarea
                id="description"
                placeholder="A family bakery in Nairobi that sells cakes for weddings and birthdays"
            />
        </div>
    ),
};

export const Dropdown: Story = {
    name: 'Select',
    render: () => (
        <div className="flex flex-col gap-2">
            <Label htmlFor="screen-select">Screen</Label>
            <Select defaultValue="desktop">
                <SelectTrigger id="screen-select" className="w-full">
                    <SelectValue placeholder="Pick a screen" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        <SelectLabel>Screens</SelectLabel>
                        <SelectItem value="desktop">Desktop 1440×900</SelectItem>
                        <SelectItem value="tablet">Tablet 834×1112</SelectItem>
                        <SelectItem value="phone">Phone 390×844</SelectItem>
                    </SelectGroup>
                </SelectContent>
            </Select>
        </div>
    ),
};

export const Choices: Story = {
    name: 'Checkbox, radio and switch',
    render: () => (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                    <Checkbox id="c1" defaultChecked />
                    <Label htmlFor="c1">Show grid</Label>
                </div>
                <div className="flex items-center gap-2">
                    <Checkbox id="c2" />
                    <Label htmlFor="c2">Snap to elements</Label>
                </div>
                <div className="flex items-center gap-2">
                    <Checkbox id="c3" disabled />
                    <Label htmlFor="c3">Disabled</Label>
                </div>
            </div>
            <RadioGroup defaultValue="simple">
                <div className="flex items-center gap-2">
                    <RadioGroupItem id="r1" value="simple" />
                    <Label htmlFor="r1">Simple</Label>
                </div>
                <div className="flex items-center gap-2">
                    <RadioGroupItem id="r2" value="advanced" />
                    <Label htmlFor="r2">Advanced</Label>
                </div>
            </RadioGroup>
            <div className="flex items-center justify-between">
                <Label htmlFor="s1">Publish automatically</Label>
                <Switch id="s1" defaultChecked />
            </div>
            <div className="flex items-center justify-between">
                <Label htmlFor="s2">Disabled</Label>
                <Switch id="s2" disabled />
            </div>
        </div>
    ),
};

export const Range: Story = {
    name: 'Slider',
    render: () => (
        <div className="flex flex-col gap-3">
            <Label>Opacity</Label>
            <Slider defaultValue={[80]} max={100} step={1} aria-label="Opacity" />
        </div>
    ),
};
