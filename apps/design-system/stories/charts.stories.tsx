import { BigNumber, Columns, GoalMeter, LineWithDots } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Charts",
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Gallery: Story = {
  render: () => (
    <div className="grid gap-8 md:grid-cols-2">
      <LineWithDots />
      <Columns />
      <GoalMeter />
      <BigNumber />
    </div>
  ),
};
