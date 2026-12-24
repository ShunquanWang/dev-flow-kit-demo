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
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.22em] text-accent uppercase">
        Frontend starter
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
        React + TypeScript + Tailwind + Vite
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-ink/70">
        项目已初始化。编辑 <code className="font-mono text-sm">src/App.tsx</code>{" "}
        后保存，即可看到热更新。
      </p>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {stack.map((item) => (
          <li
            key={item.name}
            className="flex items-baseline justify-between border border-rule bg-white/40 px-4 py-3"
          >
            <span className="font-medium">{item.name}</span>
            <span className="font-mono text-xs text-ink/55">{item.detail}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="mt-10 w-fit border border-ink bg-ink px-4 py-2 font-mono text-sm text-paper transition hover:bg-accent hover:border-accent"
        onClick={() => setCount((value) => value + 1)}
      >
        Count is {count}
      </button>

      <CalendarPanel />
    </main>
  );
}

export default App;
