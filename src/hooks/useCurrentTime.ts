import { useEffect, useState } from "react";
import { INTERVAL_MS } from "../lib/calendar";

/**
 * 从传入的首屏快照开始，每 intervalMs 返回一个新的当前时间 Date。
 * 首屏快照由调用方提供，保证时钟与默认选中日期取自同一时刻。
 */
export function useCurrentTime(
  initialNow: Date,
  intervalMs: number = INTERVAL_MS,
): Date {
  const [now, setNow] = useState<Date>(() => initialNow);

  useEffect(() => {
    const timerId = setInterval(() => {
      setNow(new Date());
    }, intervalMs);

    return () => clearInterval(timerId);
  }, [intervalMs]);

  return now;
}
