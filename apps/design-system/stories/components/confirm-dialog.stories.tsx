import { ConfirmSubmit } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Confirm Dialog",
  component: ConfirmSubmit,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof ConfirmSubmit>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InAForm: Story = {
  args: {
    label: "Delete this tenant",
    title: "Delete Northwind Arts?",
    description: "People in this tenant lose access to it. This cannot be undone.",
  },
  decorators: [
    (Story) => (
      <form onSubmit={(event) => event.preventDefault()}>
        <Story />
      </form>
    ),
  ],
};
