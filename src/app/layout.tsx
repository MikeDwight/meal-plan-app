import type { Metadata } from "next";
import Link from "next/link";
import { BottomNav } from "./bottom-nav";
import { TagColorsProvider } from "./components/tag-colors";
import { prisma } from "@/lib/prisma";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meal Plan App",
  description: "Application de planification de repas",
};

export const dynamic = "force-dynamic";

async function loadTagColors(): Promise<Record<string, string>> {
  try {
    const tags = await prisma.tag.findMany({ where: { householdId: "home-household" }, select: { name: true, color: true } });
    return Object.fromEntries(tags.map((t) => [t.name, t.color]));
  } catch {
    return {};
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const tagColors = await loadTagColors();
  return (
    <html lang="fr">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg-light text-slate-900 min-h-screen flex flex-col">
        <TagColorsProvider colors={tagColors}>
        <header className="hidden md:block sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-primary/10">
          <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-primary rounded-lg p-1.5 flex items-center justify-center">
                <span className="material-symbols-outlined text-bg-dark text-2xl">restaurant_menu</span>
              </div>
              <span className="text-xl font-bold tracking-tight">Meal Plan App</span>
            </div>
          </div>
          <nav className="max-w-4xl mx-auto px-4 overflow-x-auto">
            <div className="flex gap-6 border-t border-primary/5">
              <Link href="/" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Accueil</Link>
              <Link href="/week" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Semaine</Link>
              <Link href="/shopping" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Courses</Link>
              <Link href="/recipes" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Recettes</Link>
              <Link href="/pantry" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Garde-manger</Link>
              <Link href="/ingredients" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Articles</Link>
              <Link href="/units" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Unités</Link>
              <Link href="/aisles" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Rayons</Link>
              <Link href="/tags" className="text-sm font-medium text-slate-500 hover:text-primary pb-2 pt-1 whitespace-nowrap transition-colors border-b-2 border-transparent hover:border-primary/40">Tags</Link>
            </div>
          </nav>
        </header>

        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
          {children}
        </div>

        <BottomNav />
        </TagColorsProvider>
      </body>
    </html>
  );
}
