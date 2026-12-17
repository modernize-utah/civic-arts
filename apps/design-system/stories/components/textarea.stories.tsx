import { Textarea, Label } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Labeled: Story = {
  render: () => (
    <div className="grid max-w-md gap-2">
      <Label htmlFor="note">Note</Label>
      <Textarea id="note" defaultValue="Two events this month." />
    </div>
  ),
};
