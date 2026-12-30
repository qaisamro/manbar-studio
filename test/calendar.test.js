import assert from "node:assert/strict";
import test from "node:test";

import {
  adherence,
  currentStreak,
  longestStreak,
  planCalendar,
  slotStreak,
} from "../src/index.js";

// 2027-01-04 is a Monday.
test("planCalendar creates Mon/Wed/Fri slots with topic rotation", () => {
  const slots = planCalendar({
    startDate: "2027-01-04",
    weeks: 2,
    days: [1, 3, 5],
    topics: ["أداء", "أمان", "تجربة مستخدم"],
    platforms: ["linkedin", "x"],
  });
  assert.equal(slots.length, 6);
  assert.deepEqual(
    slots.map((slot) => slot.date),
    ["2027-01-04", "2027-01-06", "2027-01-08", "2027-01-11", "2027-01-13", "2027-01-15"],
  );
  assert.deepEqual(
    slots.map((slot) => slot.topic),
    ["أداء", "أمان", "تجربة مستخدم", "أداء", "أمان", "تجربة مستخدم"],
  );
  assert.deepEqual(
    slots.map((slot) => slot.platform),
    ["linkedin", "x", "linkedin", "x", "linkedin", "x"],
  );
});

test("planCalendar validates its options", () => {
  assert.throws(() => planCalendar({ startDate: "04/01/2027" }), /YYYY-MM-DD/);
  assert.throws(() => planCalendar({ startDate: "2027-02-30" }), /invalid calendar date/);
  assert.throws(() => planCalendar({ startDate: "2027-01-04", days: [7] }), /weekday/);
  assert.throws(() => planCalendar({ startDate: "2027-01-04", weeks: 0 }), /weeks/);
});

test("currentStreak counts consecutive days ending today or yesterday", () => {
  const records = ["2027-01-01", "2027-01-02", "2027-01-03"];
  assert.equal(currentStreak(records, "2027-01-03"), 3);
  assert.equal(currentStreak(records, "2027-01-04"), 3); // today not yet due
  assert.equal(currentStreak(records, "2027-01-05"), 0); // broken
});

test("longestStreak finds the best run", () => {
  const records = [
    "2027-01-01", "2027-01-02",
    "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08",
    "2027-01-20",
  ];
  assert.equal(longestStreak(records), 4);
  assert.equal(longestStreak([]), 0);
});

test("slotStreak and adherence measure planned vs published", () => {
  const slots = planCalendar({ startDate: "2027-01-04", weeks: 2, days: [1, 3, 5] });
  const records = [
    { date: "2027-01-04", published: true },
    { date: "2027-01-06", published: false },
    { date: "2027-01-08", published: true },
    { date: "2027-01-11", published: true },
  ];
  assert.equal(slotStreak(slots, records, "2027-01-11"), 2);
  const report = adherence(slots, records, "2027-01-11");
  assert.equal(report.due, 4);
  assert.equal(report.published, 3);
  assert.equal(report.percent, 75);
  assert.equal(report.nextSlot.date, "2027-01-13");
});
