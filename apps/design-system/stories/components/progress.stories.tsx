import { Progress, ProgressLabel, ProgressValue } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Progress",
  component: Progress,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLabel: Story = {
  args: { value: 60 },
  render: (args) => (
    <Progress {...args} className="max-w-md">
      <ProgressLabel>Report complete</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
};
