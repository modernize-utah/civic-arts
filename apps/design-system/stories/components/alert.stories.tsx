import { Alert, AlertDescription, AlertTitle } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Alert",
  component: Alert,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Status: Story = {
  render: () => (
    <Alert role="status">
      <AlertTitle>Saved</AlertTitle>
      <AlertDescription>Your changes were saved.</AlertDescription>
    </Alert>
  ),
};

export const Problem: Story = {
  render: () => (
    <Alert variant="destructive">
      <AlertDescription>Not saved. Check the highlighted fields.</AlertDescription>
    </Alert>
  ),
};
