import { Checkbox } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Labeled: Story = {
  render: () => (
    <label className="flex min-h-11 items-center gap-3">
      <Checkbox defaultChecked />
      Send me a copy
    </label>
  ),
};
