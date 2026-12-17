import { Breadcrumbs } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Breadcrumb",
  component: Breadcrumbs,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Trail: Story = {
  args: { items: [{ href: "#", label: "Portal" }, { href: "#", label: "Meetings" }, { label: "November board meeting" }] },
};
