import { FlameBadge, GradientBand, Wordmark } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Brand",
  component: Wordmark,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Wordmark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WordmarkLogo: Story = {
  render: () => (
    <Wordmark />
  ),
};

export const FlameBadgeMark: Story = {
  render: () => (
    <FlameBadge />
  ),
};

export const Band: Story = {
  render: () => (
    <GradientBand />
  ),
};
