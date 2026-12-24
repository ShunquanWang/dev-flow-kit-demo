interface CalendarControlsProps {
  onPrevYear: () => void;
  onNextYear: () => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
}

interface NavItem {
  label: string;
  onClick: () => void;
}

const BUTTON_CLASS =
  "border border-night-line px-3 py-1.5 font-mono text-xs transition hover:border-night-accent hover:text-night-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night";

export function CalendarControls({
  onPrevYear,
  onNextYear,
  onPrevMonth,
  onNextMonth,
  onPrevDay,
  onNextDay,
}: CalendarControlsProps) {
  const navGroups: NavItem[] = [
    { label: "上一年", onClick: onPrevYear },
    { label: "下一年", onClick: onNextYear },
    { label: "上一月", onClick: onPrevMonth },
    { label: "下一月", onClick: onNextMonth },
    { label: "上一日", onClick: onPrevDay },
    { label: "下一日", onClick: onNextDay },
  ];

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {navGroups.map((item) => (
        <button
          key={item.label}
          type="button"
          aria-label={item.label}
          className={BUTTON_CLASS}
          onClick={item.onClick}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
