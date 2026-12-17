import {
  AppBanner,
  AppFooter,
  AppShell,
  ContentSection,
  HeaderNav,
  MainContent,
  PageHeader,
  SideNav,
  type SideNavEntry,
} from "@mc/ui";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FileText, Home, Settings, Users } from "lucide-react";

const items: SideNavEntry[] = [
  { id: "home", label: "Home", href: "#home", current: true, icon: <Home className="size-5" /> },
  { id: "people", label: "People", href: "#people", icon: <Users className="size-5" />, badge: <span className="rounded-full bg-gold px-2 text-xs font-bold text-brand">3</span> },
  {
    id: "records",
    label: "Records",
    icon: <FileText className="size-5" />,
    items: [
      { id: "reports", label: "Reports", href: "#reports", icon: <FileText className="size-5" /> },
      { id: "settings", label: "Settings", href: "#settings", icon: <Settings className="size-5" /> },
    ],
  },
];

const brand = <span className="font-heading text-sm font-bold tracking-wide">NORTHWIND</span>;

const meta = {
  title: "Layout/App shell",
  tags: ["autodocs"],
  component: AppShell,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  args: {
    brand,
    items,
    title: "People",
    actions: <button type="button" className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-muted">Account</button>,
    banner: "You are viewing this workspace as a guest.",
    sideFooter: <p className="truncate text-sm">Jordan Example</p>,
    footer: "100 Main Street",
    children: (
      <>
        <PageHeader title="People" description="Everyone who can open this workspace." actions={<button type="button" className="rounded-md bg-primary px-4 py-2 font-heading text-sm font-bold text-primary-foreground">Add person</button>} />
        <ContentSection title="Directory" description="Names shown here are examples.">
          <p>Two people have access.</p>
        </ContentSection>
      </>
    ),
  },
};

export const WideCanvas: Story = {
  args: {
    ...SignedIn.args,
    title: "Canvas",
    wide: true,
    banner: undefined,
    children: <PageHeader title="Canvas" description="The main region can grow past the reading width." />,
  },
};

export const SideNavigation: StoryObj<typeof SideNav> = {
  render: () => (
    <div className="flex h-[32rem]">
      <SideNav label="Main" brand={brand} items={items} footer={<p className="text-sm">Jordan Example</p>} onCollapsedChange={() => undefined} />
    </div>
  ),
};

export const Header: StoryObj<typeof HeaderNav> = {
  render: () => (
    <HeaderNav title="People" onMenuClick={() => undefined}>
      <button type="button" className="rounded-md px-3 py-2 text-sm font-semibold hover:bg-muted">Account</button>
    </HeaderNav>
  ),
};

export const Main: StoryObj<typeof MainContent> = {
  render: () => (
    <div className="h-[28rem] border border-border">
      <MainContent>
        <PageHeader title="Reports" description="A scrolling region with a page title, a section, and a footer." />
        <ContentSection title="This month">Three reports are due.</ContentSection>
        <AppBanner>Draft, not certified.</AppBanner>
        <AppFooter>100 Main Street</AppFooter>
      </MainContent>
    </div>
  ),
};
