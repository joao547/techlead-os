"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { KanbanSquare, LayoutDashboard, Settings, Users, MessageSquareText, StickyNote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";
import { buildTeamContextHref, withTeamContext } from "@/lib/team-context";

type TeamOption = { id: string; name: string };

type Props = {
  title: string;
  description?: string;
  role: "TECH_LEAD" | "DEVELOPER";
  userName?: string | null;
  userEmail?: string | null;
  actions?: ReactNode;
  children: ReactNode;
  teams?: TeamOption[];
  selectedTeamId?: string | null;
};

const navItems = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  { href: "/activities", label: "Quadro de atividades", icon: KanbanSquare },
  { href: "/daily", label: "Daily", icon: MessageSquareText },
  { href: "/team-members", label: "Time e férias", icon: Users },
  { href: "/notes", label: "Anotações", icon: StickyNote },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ title, description, role, userName, userEmail, actions, children, teams = [], selectedTeamId = null }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleLabel = role === "TECH_LEAD" ? "Tech Lead" : "Desenvolvedor";
  const initials = (userName || userEmail || "U")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const mobileNavItems = [
    { href: "/", label: "Início", icon: LayoutDashboard },
    { href: "/activities", label: "Quadro", icon: KanbanSquare },
    { href: "/daily", label: "Daily", icon: MessageSquareText },
    { href: "/team-members", label: "Time", icon: Users },
    { href: "/notes", label: "Notas", icon: StickyNote },
    ...(role === "TECH_LEAD" ? [{ href: "/admin/settings", label: "Config.", icon: Settings }] : []),
  ];

  function onTeamChange(next: string) {
    const nextTeamId = next || null;
    const href = buildTeamContextHref(pathname, searchParams.toString(), nextTeamId);
    router.push(href);
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur supports-[backdrop-filter]:bg-surface-container-lowest/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link href={withTeamContext("/", selectedTeamId)} className="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30" aria-label="Ir para o início">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-on-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                <KanbanSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-[18px] font-semibold tracking-[-0.1px] text-on-surface">TechLead OS</span>
            </Link>

            <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(pathname, item.href) || (item.href === "/team-members" && pathname.startsWith("/unavailabilities"));
                return (
                  <Link
                    key={item.href}
                    href={withTeamContext(item.href, selectedTeamId)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                      active
                        ? "bg-surface-variant text-on-surface"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
              {role === "TECH_LEAD" ? (
                <Link
                  href={withTeamContext("/admin/settings", selectedTeamId)}
                  aria-current={isActive(pathname, "/admin/settings") ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                    isActive(pathname, "/admin/settings")
                      ? "bg-surface-variant text-on-surface"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                  )}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Configurações
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2">
              <label htmlFor="team-context" className="text-[11px] font-semibold text-on-surface-variant">Time</label>
              <select
                id="team-context"
                value={selectedTeamId ?? ""}
                onChange={(e) => onTeamChange(e.target.value)}
                className="h-9 max-w-[220px] rounded-md border border-outline-variant bg-surface-container-lowest px-2 text-[12px] font-medium text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                aria-label="Selecionar time"
              >
                <option value="">Todos os times</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="hidden items-center gap-3 border-r border-outline-variant pr-3 lg:flex">
              <div className="text-right">
                <p className="text-sm font-semibold leading-5 text-on-surface">{userName || userEmail}</p>
                <p className="text-[11px] leading-4 text-on-surface-variant">{roleLabel}</p>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface-container-high text-[11px] font-semibold text-on-surface-variant" aria-hidden="true">
                {initials || "U"}
              </div>
            </div>
            <div className="lg:hidden">
              <Badge variant={role === "TECH_LEAD" ? "default" : "secondary"}>{roleLabel}</Badge>
            </div>
            <SignOutButton />
          </div>
        </div>

        <div className="border-t border-outline-variant px-4 py-2 md:hidden">
          <label htmlFor="team-context-mobile" className="mb-1 block text-[11px] font-semibold text-on-surface-variant">Time</label>
          <select
            id="team-context-mobile"
            value={selectedTeamId ?? ""}
            onChange={(e) => onTeamChange(e.target.value)}
            className="h-9 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-2 text-[13px] font-medium text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            aria-label="Selecionar time"
          >
            <option value="">Todos os times</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </header>

      <main id="conteudo-principal" className="mx-auto w-full max-w-7xl px-4 py-6 pb-24 md:px-6 md:py-8 md:pb-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">TechLead OS</p>
            <h1 className="font-display text-[28px] font-bold leading-9 tracking-[-0.25px] text-on-surface md:text-[36px] md:leading-[44px] md:tracking-[-0.5px]">
              {title}
            </h1>
            {description ? <p className="max-w-3xl text-sm leading-6 text-on-surface-variant">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>

        <div className="space-y-6">{children}</div>
      </main>

      <nav
        aria-label="Navegação mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface-container-lowest/95 backdrop-blur supports-[backdrop-filter]:bg-surface-container-lowest/90 md:hidden"
      >
        <div className="mx-auto grid max-w-7xl" style={{ gridTemplateColumns: `repeat(${mobileNavItems.length}, minmax(0, 1fr))` }}>
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href) || (item.href === "/team-members" && pathname.startsWith("/unavailabilities"));
            return (
              <Link
                key={item.href}
                href={withTeamContext(item.href, selectedTeamId)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30",
                  active ? "bg-surface-container-low text-primary" : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
