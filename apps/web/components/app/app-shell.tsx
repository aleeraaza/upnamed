import {
  BookOpenText,
  ChevronsUpDown,
  Globe,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Wordmark } from "@/components/wordmark";

type Section = "overview" | "fixes";

const NAV: { key: Section; href: string; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", href: "/app", label: "Overview", icon: LayoutDashboard },
  { key: "fixes", href: "/app/fixes", label: "Fixes", icon: Wrench },
];

const SOON = [
  { label: "Questions", icon: ListChecks },
  { label: "Answers", icon: MessageSquareText },
  { label: "Competitors", icon: Users },
  { label: "Sources", icon: Globe },
  { label: "Reports", icon: BookOpenText },
];

/** App layout (design canvas "App — Overview"): shadcn sidebar + inset content. */
export function AppShell({
  active,
  title,
  workspaceName,
  place,
  fixCount,
  actions,
  children,
}: {
  active: Section;
  title: string;
  workspaceName: string;
  place: string;
  fixCount: number;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const initials = workspaceName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="gap-3">
          <Link href="/" className="px-2 pt-1" aria-label="Upnamed home">
            <Wordmark className="text-base" />
          </Link>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" className="border bg-background" tooltip="Switch client">
                <Avatar className="size-7 rounded-md">
                  <AvatarFallback className="rounded-md bg-accent text-xs font-semibold text-accent-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="flex flex-col leading-tight">
                  <span className="text-[13px] font-semibold">{workspaceName}</span>
                  <span className="text-[11px] text-muted-foreground">{place}</span>
                </span>
                <ChevronsUpDown className="ml-auto" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.map((n) => (
                  <SidebarMenuItem key={n.key}>
                    <SidebarMenuButton asChild isActive={n.key === active} tooltip={n.label}>
                      <Link href={n.href} aria-current={n.key === active ? "page" : undefined}>
                        <n.icon />
                        <span>{n.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {n.key === "fixes" ? (
                      <SidebarMenuBadge className="bg-accent text-accent-foreground">
                        {fixCount}
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Coming soon</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {SOON.map((s) => (
                  <SidebarMenuItem key={s.label}>
                    <SidebarMenuButton
                      disabled
                      aria-disabled="true"
                      className="text-muted-foreground"
                    >
                      <s.icon />
                      <span>{s.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="flex flex-col gap-1.5 rounded-lg border bg-background p-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Demo workspace</span>
            Sample data from offline engines.
            <Link href="/audit" className="font-medium text-primary hover:underline">
              Run a free audit →
            </Link>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 md:px-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <Separator orientation="vertical" className="mr-1 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden sm:block">{workspaceName}</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Badge variant="outline" className="ml-1">
              Demo
            </Badge>
          </div>
          {actions}
        </header>
        <div className="flex flex-col gap-5 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
