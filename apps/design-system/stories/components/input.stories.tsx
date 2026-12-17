import { Input, Label } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Input",
  component: Input,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Labeled: Story = {
  render: () => (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="email">Email address</Label>
      <Input id="email" type="email" defaultValue="jordan@example.com" />
    </div>
  ),
};

export const Invalid: Story = {
  render: () => (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="email-bad">Email address</Label>
      <Input id="email-bad" type="email" defaultValue="jordan@" aria-invalid aria-describedby="email-bad-message" />
      <p id="email-bad-message" className="text-sm text-destructive">Enter a full email address.</p>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="email-off">Email address</Label>
      <Input id="email-off" disabled defaultValue="jordan@example.com" />
    </div>
  ),
};
