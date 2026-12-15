import { useEffect, useState } from "react";

export type TimeGreeting = { ar: string; en: string; icon: "sun" | "moon"; isMorning: boolean };

/**
 * Greeting for the hour on the user's own device clock:
 * 04:00–11:59 صباح الخير / Good morning, otherwise مساء الخير (Good afternoon until 17:00, then Good evening).
 */
export function timeGreeting(date: Date = new Date()): TimeGreeting {
  const h = date.getHours();
  const isMorning = h >= 4 && h < 12;
  return {
    ar: isMorning ? "صباح الخير" : "مساء الخير",
    en: isMorning ? "Good morning" : h >= 12 && h < 17 ? "Good afternoon" : "Good evening",
    icon: isMorning ? "sun" : "moon",
    isMorning,
  };
}

/** Same greeting as a hook: checks the clock every minute, so a page left open changes from morning to evening by itself. */
export function useTimeGreeting(): TimeGreeting {
  const [greeting, setGreeting] = useState<TimeGreeting>(() => timeGreeting());
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = timeGreeting();
      setGreeting((prev) => (prev.en === next.en ? prev : next));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return greeting;
}
