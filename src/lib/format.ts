const TIME_ZONE = "Africa/Johannesburg";

const parts = new Intl.DateTimeFormat("en-ZA", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

function pick(date: Date) {
  const p = Object.fromEntries(
    parts.formatToParts(date).map((x) => [x.type, x.value]),
  );
  return {
    day: String(Number(p.day)),
    month: String(p.month).replace(/\./g, ""),
    year: String(p.year),
  };
}

/** "2 Dec", or "2 Dec 2027" when it is not this year. */
export function formatDate(iso: string, now = new Date()): string {
  const d = pick(new Date(iso));
  const sameYear = d.year === pick(now).year;
  return sameYear ? `${d.day} ${d.month}` : `${d.day} ${d.month} ${d.year}`;
}

export function formatDateTime(iso: string, now = new Date()): string {
  const time = new Date(iso).toLocaleTimeString("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TIME_ZONE,
  });
  return `${formatDate(iso, now)}, ${time}`;
}
