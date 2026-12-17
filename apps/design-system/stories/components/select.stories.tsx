import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Label } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Select",
  component: Select,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Labeled: Story = {
  render: () => (
    <div className="grid max-w-sm gap-2">
      <Label id="org-label">Organization</Label>
      <Select defaultValue="north" items={{ north: "Northwind", south: "Southgate" }}>
        <SelectTrigger className="w-full" aria-labelledby="org-label">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="north">Northwind</SelectItem>
          <SelectItem value="south">Southgate</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};
