import type { Preview } from "@storybook/nextjs-vite";
import { brandFontVariables } from "@mc/brand/fonts";
import { Toaster } from "@mc/ui";
import "../app/globals.css";

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      storySort: {
        order: ["Layout", "Components"],
      },
    },
    a11y: {
      test: "error",
    },
  },
  decorators: [
    (Story) => (
      <div className={`min-h-screen bg-background font-sans text-foreground antialiased ${brandFontVariables}`}>
        <Story />
        <Toaster />
      </div>
    ),
  ],
};

export default preview;
