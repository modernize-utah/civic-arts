import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Library",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Primary</Button>
      <Button variant="outline">Outline</Button>
      <Button size="sm">Small</Button>
      <Button size="cta">Call to action</Button>
      <Button variant="link">Link</Button>
      <Button variant="gold">Accent</Button>
    </div>
  ),
};

export const Status: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Badge variant="good">Active</Badge>
      <Badge variant="warn">Invited</Badge>
      <Badge variant="bad">Overdue</Badge>
      <Badge variant="muted">Access ended</Badge>
    </div>
  ),
};

export const Fields: Story = {
  render: () => (
    <div className="grid max-w-md gap-4">
      <div className="grid gap-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" type="email" defaultValue="jordan@example.com" />
      </div>
      <div className="grid gap-2">
        <Label>Organization</Label>
        <Select defaultValue="north" items={{ north: "Northwind" }}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="north">Northwind</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="note">Note</Label>
        <Textarea id="note" defaultValue="Two events this month." />
      </div>
      <label className="flex min-h-11 items-center gap-3">
        <Checkbox defaultChecked />
        Send me a copy
      </label>
    </div>
  ),
};

export const Surfaces: Story = {
  render: () => (
    <div className="grid max-w-xl gap-4">
      <Alert>
        <AlertDescription>Your changes were saved.</AlertDescription>
      </Alert>
      <Card>
        <CardHeader>
          <CardTitle>Your tasks</CardTitle>
          <CardDescription>2 reports due this month.</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-2/5" />
        </CardContent>
      </Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Jordan Example</TableCell>
            <TableCell><Badge variant="good">Active</Badge></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};
