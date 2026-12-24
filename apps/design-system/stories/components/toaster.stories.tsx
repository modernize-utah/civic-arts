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

export const Saved: Story = {
  render: () => (
    <Button variant="outline" onClick={() => toast.success("Saved.")}>
      Show saved toast
    </Button>
  ),
};

export const Success: Story = {
  render: () => (
    <Button variant="outline" onClick={() => toast.success("Profile saved.")}>
      Show success toast
    </Button>
  ),
};

export const Error: Story = {
  render: () => (
    <Button variant="outline" onClick={() => toast.error("Not saved. Something went wrong. Please try again.")}>
      Show error toast
    </Button>
  ),
};
