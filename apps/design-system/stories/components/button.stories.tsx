import { Button } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Button",
  component: Button,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Default</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="gold">Gold</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="xs">Extra small</Button>
      <Button size="sm">Small</Button>
      <Button>Default (44px)</Button>
      <Button size="lg">Large</Button>
      <Button size="cta">Call to action</Button>
      <Button size="icon" aria-label="Add">+</Button>
      <Button size="icon-sm" aria-label="Add">+</Button>
      <Button size="icon-xs" aria-label="Add">+</Button>
      <Button size="icon-lg" aria-label="Add">+</Button>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Button disabled>Saving…</Button>
  ),
};
