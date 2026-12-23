import { Button, FullPageModal } from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

const meta = {
  title: "Components/Full Page Modal",
  component: FullPageModal,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof FullPageModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  args: {
    open: false,
    onOpenChange: () => undefined,
    title: "Help on this page",
    children: null,
  },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <div className="p-8">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open help
        </Button>
        <FullPageModal
          open={open}
          onOpenChange={setOpen}
          title="Help on this page"
          description="Guidance for the page you are on."
        >
          <p>Use this surface for long-form contextual content that should cover the page.</p>
        </FullPageModal>
      </div>
    );
  },
};
