import { Button, CountedField, Field, FormActions, FormMessage, Input, Textarea } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta = {
  title: "Components/Field",
  component: Field,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Labeled: Story = {
  args: {
    label: "Email address",
    htmlFor: "email",
    children: <Input id="email" type="email" defaultValue="jordan@example.com" />,
  },
};

export const WithHint: Story = {
  args: {
    label: "Day job",
    htmlFor: "day-job",
    hint: "What you do outside this organization.",
    children: <Input id="day-job" defaultValue="Teacher" />,
  },
};

export const Invalid: Story = {
  args: {
    label: "Email address",
    htmlFor: "email-bad",
    error: "Enter a full email address.",
    children: <Input id="email-bad" type="email" defaultValue="jordan@" />,
  },
};

export const ProfileExample: Story = {
  args: { label: "Profile", children: null },
  render: () => (
    <form
      className="grid max-w-xl gap-5"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <CountedField id="bio" name="bio" label="Bio" prompt="A few sentences about you." defaultValue="" max={1000} long rows={4} />
      <Field label="Mailing address" htmlFor="mailing">
        <Textarea id="mailing" name="mailing" rows={3} defaultValue="" />
      </Field>
      <FormMessage result={{ ok: true, message: "Saved on this page. No navigation." }} />
      <FormActions>
        <Button type="submit">Save profile</Button>
        <Button type="reset" variant="outline">
          Discard changes
        </Button>
      </FormActions>
    </form>
  ),
};
