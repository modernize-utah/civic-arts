import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, Badge } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Table",
  component: Table,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: () => (
    <Table>
      <TableCaption>People in Northwind</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Jordan Example</TableCell>
          <TableCell>
            <Badge variant="good">Active</Badge>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Sam Sample</TableCell>
          <TableCell>
            <Badge variant="warn">Invited</Badge>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};
