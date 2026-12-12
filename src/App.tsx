import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { ApprovalModel } from "./components/ApprovalModel";
import { Logo } from "./components/Logo";

export default function App() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <div className="min-h-screen bg-[#fafaf8] text-slate-900 transition-colors dark:bg-[#0a100e] dark:text-slate-100">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#" aria-label="Pesquisômetro — início">
          <Logo />
        </a>
        <button
          onClick={() => setDark((d) => !d)}
          aria-label="Alternar modo escuro"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-16 sm:px-8">
        <section className="pb-10 pt-6 sm:pt-10">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            A aprovação do governo, medida todos os dias pelas notícias.
          </h1>
        </section>

        <ApprovalModel />

        <footer className="flex flex-col gap-1 pt-10 text-xs text-slate-400 dark:text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Estimativa diária a partir da cobertura da imprensa. Atualizado duas vezes ao dia: parcial às 12h e fechamento às 23h59.</p>
          <p className="font-semibold text-slate-500 dark:text-slate-400">Pesquisômetro</p>
        </footer>
      </main>
    </div>
  );
}
