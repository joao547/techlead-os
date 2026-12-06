import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, ClipboardList, LayoutDashboard, Settings, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/sign-out-button";

type Props = {
  title: string;
  description?: string;
  role: "TECH_LEAD" | "DEVELOPER";
  userName?: string | null;
  userEmail?: string | null;
  actions?: ReactNode;
  children: ReactNode;
};

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/team-members", label: "Pessoas", icon: Users },
  { href: "/unavailabilities", label: "Indisponibilidades", icon: CalendarDays },
  { href: "/activities", label: "Atividades", icon: ClipboardList },
];

export function AppShell({ title, description, role, userName, userEmail, actions, children }: Props) {
  const roleLabel = role === "TECH_LEAD" ? "Tech Lead" : "Desenvolvedor";

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6 md:px-6 lg:px-8">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-6 rounded-2xl border bg-white/90 p-5 shadow-sm backdrop-blur">
            <Link href="/" className="block">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">TechLead OS</div>
              <div className="mt-2 text-lg font-semibold text-slate-900">Gestão do time</div>
              <p className="mt-1 text-sm text-muted-foreground">Pessoas, agenda e entregas em um só lugar.</p>
            </Link>

            <nav className="mt-6 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                  >
                    <Icon className="h-4 w-4 text-slate-500" />
                    {item.label}
                  </Link>
                );
              })}
              {role === "TECH_LEAD" ? (
                <Link
                  href="/admin/settings"
                  className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-950"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  Configurações
                </Link>
              ) : null}
            </nav>

            <div className="mt-6 rounded-xl border bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Sessão</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{userName || "Usuário"}</p>
              <p className="text-xs text-muted-foreground break-all">{userEmail}</p>
              <div className="mt-3">
                <Badge variant={role === "TECH_LEAD" ? "default" : "secondary"}>{roleLabel}</Badge>
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 rounded-2xl border bg-white/90 p-5 shadow-sm backdrop-blur">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 lg:hidden">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">TechLead OS</span>
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl">{title}</h1>
                  {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2 lg:hidden">
                  {navItems.map((item) => (
                    <Link key={item.href} href={item.href} className="rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      {item.label}
                    </Link>
                  ))}
                  {role === "TECH_LEAD" ? (
                    <Link href="/admin/settings" className="rounded-full border bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">Configurações</Link>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-medium text-slate-900">{userName || userEmail}</p>
                  <p className="text-xs text-muted-foreground">{roleLabel}</p>
                </div>
                {actions}
                <SignOutButton />
              </div>
            </div>
          </header>
          <main className="space-y-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
