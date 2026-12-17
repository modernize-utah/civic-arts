import { Button, Toaster, toast } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Toaster",
  component: Toaster,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Toaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: () => (
    <>
      <Toaster />
      <Button variant="outline" onClick={() => toast.success("Config copied.")}>
        Show a toast
      </Button>
    </>
  ),
};
