import { TenantBrand } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Tenant Brand",
  component: TenantBrand,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof TenantBrand>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Choices: Story = {
  args: {
    tenants: [
      { id: "a", name: "Northwind Arts", mark: null, wordmark: null },
      { id: "b", name: "Southgate Theatre", mark: null, wordmark: null },
    ],
    selectedId: "a",
    onSelect: () => {},
  },
  decorators: [
    (Story) => (
      <div className="max-w-xs bg-sidebar p-4 text-sidebar-foreground">
        <Story />
      </div>
    ),
  ],
};
