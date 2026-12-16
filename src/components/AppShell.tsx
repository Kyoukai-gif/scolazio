"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface UserState {
  name: string;
  hearts: number;
  xpTotal: number;
  streakCount: number;
}

const TABS = [
  { href: "/matieres", label: "Matières", icon: "📚" },
  { href: "/parcours", label: "Parcours", icon: "🧭" },
  { href: "/progression", label: "Progression", icon: "📈" },
  { href: "/controles", label: "Contrôles", icon: "📝" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<UserState | null>(null);
  const immersive = pathname?.startsWith("/activite/") || pathname?.startsWith("/controles/nouveau");

  useEffect(() => {
    let active = true;
    const load = () =>
      fetch("/api/state")
        .then((r) => r.json())
        .then((d) => active && setState(d))
        .catch(() => {});
    load();
    const interval = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pathname]);

  if (immersive) {
    return <div className="min-h-dvh">{children}</div>;
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-slate-100 bg-cream/95 px-4 py-3 backdrop-blur">
        <Link href="/parcours" className="flex items-center gap-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-sm font-black text-white shadow">
            S
          </span>
          <span className="text-lg font-black tracking-tight text-primary">Scolazio</span>
        </Link>
        <div className="flex items-center gap-2">
          {state && (
            <>
              <Link
                href="/progression"
                className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-600"
                title={`${state.xpTotal} XP`}
              >
                ⭐ {state.xpTotal}
              </Link>
              <Link
                href="/progression"
                className="flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-sm font-bold text-rose-500"
                title={`${state.hearts} vies`}
              >
                ❤️ {state.hearts}
              </Link>
              {state.streakCount > 1 && (
                <span
                  className="hidden items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-sm font-bold text-orange-500 sm:flex"
                  title={`${state.streakCount} jours de série`}
                >
                  🔥 {state.streakCount}
                </span>
              )}
            </>
          )}
          <button
            type="button"
            aria-label="Profil"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600"
            onClick={() => (window.location.href = "/progression")}
          >
            {(state?.name ?? "?").slice(0, 1).toUpperCase()}
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg">
          {TABS.map((tab) => {
            const active = pathname === tab.href || pathname?.startsWith(tab.href + "/");
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold transition-colors ${
                  active ? "tab-active" : "text-slate-400"
                }`}
              >
                <span className={`text-xl ${active ? "scale-110" : ""} transition-transform`}>{tab.icon}</span>
                {tab.label}
                <span className={`h-1 w-6 rounded-full ${active ? "bg-primary" : "bg-transparent"}`} />
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
