/**
 * Content calendar planner: weekly slots, topic/platform rotation and
 * streak tracking. All dates are UTC ISO days (YYYY-MM-DD) so plans are
 * identical in every timezone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDay(isoDay) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(String(isoDay ?? ""));
  if (!match) throw new TypeError(`date must be YYYY-MM-DD, got: ${isoDay}`);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (date.toISOString().slice(0, 10) !== isoDay) {
    throw new TypeError(`invalid calendar date: ${isoDay}`);
  }
  return date;
}

function toIsoDay(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(isoDay, days) {
  return toIsoDay(new Date(parseDay(isoDay).getTime() + days * DAY_MS));
}

/**
 * Plan publishing slots.
 * options: {
 *   startDate: "YYYY-MM-DD" (required),
 *   weeks = 4,
 *   days = [1, 3, 5],          // UTC weekdays, 0=Sunday … 6=Saturday
 *   topics = [],               // rotated round-robin
 *   platforms = ["linkedin"],  // rotated round-robin
 *   time = "19:00",            // local wall-clock label kept as-is
 * }
 * Returns slots sorted by date: [{ date, weekday, time, topic, platform }].
 */
export function planCalendar(options = {}) {
  const {
    startDate,
    weeks = 4,
    days = [1, 3, 5],
    topics = [],
    platforms = ["linkedin"],
    time = "19:00",
  } = options;

  parseDay(startDate); // validates
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) {
    throw new TypeError("weeks must be an integer between 1 and 52");
  }
  if (!Array.isArray(days) || days.length === 0 || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    throw new TypeError("days must be a non-empty array of weekday numbers 0-6");
  }
  if (!Array.isArray(platforms) || platforms.length === 0) {
    throw new TypeError("platforms must be a non-empty array");
  }

  const wanted = new Set(days);
  const slots = [];
  const totalDays = weeks * 7;
  for (let offset = 0; offset < totalDays; offset += 1) {
    const date = addDays(startDate, offset);
    const weekday = parseDay(date).getUTCDay();
    if (!wanted.has(weekday)) continue;
    const index = slots.length;
    slots.push({
      date,
      weekday,
      time,
      topic: topics.length ? topics[index % topics.length] : null,
      platform: platforms[index % platforms.length],
    });
  }
  return slots;
}

/** Normalize a list of published records/dates into a Set of ISO days. */
function publishedDays(records) {
  const days = new Set();
  for (const record of records ?? []) {
    const day = typeof record === "string" ? record : record?.date;
    if (typeof day === "string") {
      parseDay(day);
      if (typeof record === "string" || record.published !== false) days.add(day);
    }
  }
  return days;
}

/**
 * Current publishing streak ending today (or yesterday, so an evening
 * poster is not "broken" before today's slot). Counts consecutive days.
 */
export function currentStreak(records, today) {
  parseDay(today);
  const days = publishedDays(records);
  let cursor = days.has(today) ? today : addDays(today, -1);
  if (!days.has(cursor)) return 0;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive published days in the records. */
export function longestStreak(records) {
  const days = [...publishedDays(records)].sort();
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return longest;
}

/**
 * Slot-based streak: consecutive planned slots (most recent first,
 * ignoring future slots) that were actually published.
 */
export function slotStreak(slots, records, today) {
  parseDay(today);
  const days = publishedDays(records);
  const due = slots.filter((slot) => slot.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  for (const slot of due) {
    if (!days.has(slot.date)) break;
    streak += 1;
  }
  return streak;
}

/** Adherence: published due slots / due slots, as a rounded percent. */
export function adherence(slots, records, today) {
  parseDay(today);
  const days = publishedDays(records);
  const due = slots.filter((slot) => slot.date <= today);
  const published = due.filter((slot) => days.has(slot.date)).length;
  return {
    due: due.length,
    published,
    missed: due.length - published,
    percent: due.length ? Math.round((published / due.length) * 100) : 100,
    nextSlot: slots.find((slot) => slot.date > today) ?? null,
  };
}
