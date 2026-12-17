import { Separator } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Separator",
  component: Separator,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: () => (
    <div className="grid max-w-md gap-3">
      <p className="mb-0">Above</p>
      <Separator />
      <p className="mb-0">Below</p>
    </div>
  ),
};
