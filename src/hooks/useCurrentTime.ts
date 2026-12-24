import { useEffect, useState } from "react";
import { INTERVAL_MS } from "../lib/calendar";

/** 每 intervalMs 返回一个新的当前时间 Date。 */
export function useCurrentTime(intervalMs: number = INTERVAL_MS): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timerId = setInterval(() => {
      setNow(new Date());
    }, intervalMs);

    return () => clearInterval(timerId);
  }, [intervalMs]);

  return now;
}
