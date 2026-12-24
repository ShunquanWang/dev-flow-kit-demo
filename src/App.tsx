import { useState } from "react";
import { CalendarPanel } from "./components/CalendarPanel";

const stack = [
  { name: "React", detail: "19" },
  { name: "TypeScript", detail: "strict" },
  { name: "Tailwind CSS", detail: "v4" },
  { name: "Vite", detail: "dev server" },
] as const;

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <header className="border-b border-night-line">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <span className="text-lg font-semibold tracking-tight text-paper">DevFlow</span>
        </div>
      </header>
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.22em] text-night-accent uppercase">
        Frontend starter
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
        React + TypeScript + Tailwind + Vite
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-paper/70">
        项目已初始化。编辑 <code className="font-mono text-sm">src/App.tsx</code>{" "}
        后保存，即可看到热更新。
      </p>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {stack.map((item) => (
          <li
            key={item.name}
            className="flex items-baseline justify-between border border-night-line bg-night-raised px-4 py-3"
          >
            <span className="font-medium">{item.name}</span>
            <span className="font-mono text-xs text-paper/70">{item.detail}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="mt-10 w-fit border border-paper bg-paper px-4 py-2 font-mono text-sm text-night transition hover:bg-night-accent hover:border-night-accent hover:text-night focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night"
        onClick={() => setCount((value) => value + 1)}
      >
        Count is {count}
      </button>

      <CalendarPanel />
    </main>
    </>
  );
}

export default App;
