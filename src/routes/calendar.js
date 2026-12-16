'use strict';
/** Islamic & Shamsi calendar: every day shows Gregorian + Hijri dates,
 *  important Islamic events starred, Ramadan highlighted, navigation by
 *  Shamsi month or Hijri month, tap a day for its events/tasks/schedule. */
const express = require('express');
const { db } = require('../db');
const H = require('../helpers');
const HJ = require('../hijri');

const router = express.Router();

router.get('/', (req, res) => {
  const uid = req.user.id;
  const today = req.now().date;
  const mode = req.query.mode === 'hijri' ? 'hijri' : 'shamsi';
  const anchor = H.validDate(req.query.date) || today;
  const selected = H.validDate(req.query.day) || today;

  /* ---- displayed month range ---- */
  let monthStart, monthEnd, titleShamsi, titleHijri;
  if (mode === 'hijri') {
    monthStart = HJ.hijriMonthStart(anchor);
    monthEnd = HJ.addDays(HJ.shiftHijriMonth(anchor, 1), -1);
  } else {
    monthStart = `${anchor.slice(0, 8)}01`;
    monthEnd = `${anchor.slice(0, 8)}${String(H.monthDays(anchor)).padStart(2, '0')}`;
  }
  const hStart = HJ.hijriParts(monthStart);
  const hEnd = HJ.hijriParts(monthEnd);
  titleHijri = hStart.month === hEnd.month && hStart.year === hEnd.year
    ? `${HJ.hijriMonthName(hStart.month, req.lang)} ${hStart.year}${req.lang === 'ur' ? ' ہجری' : ' AH'}`
    : `${HJ.formatHijri(monthStart, req.lang)} – ${HJ.formatHijri(monthEnd, req.lang)}`;
  titleShamsi = monthStart.slice(0, 7) === monthEnd.slice(0, 7)
    ? res.locals.fmtMonth(monthStart.slice(0, 7))
    : `${res.locals.fmtMonth(monthStart.slice(0, 7))} – ${res.locals.fmtMonth(monthEnd.slice(0, 7))}`;

  /* ---- pad to full Monday..Sunday weeks ---- */
  const gridStart = H.weekStart(monthStart);
  let gridEnd = monthEnd;
  while ((new Date(gridEnd + 'T00:00:00Z').getUTCDay() + 6) % 7 !== 6) gridEnd = H.addDays(gridEnd, 1);

  /* ---- user's tasks + schedule occurrences in the visible range ---- */
  const taskCounts = {};
  for (const r of db.prepare(
    'SELECT due_date, COUNT(*) AS n FROM tasks WHERE user_id = ? AND due_date BETWEEN ? AND ? GROUP BY due_date'
  ).all(uid, gridStart, gridEnd)) taskCounts[r.due_date] = r.n;

  const evRows = db.prepare('SELECT * FROM events WHERE user_id = ? ORDER BY start_date, start_time LIMIT 300').all(uid);
  const eventCounts = {};
  const dayEvents = [];
  for (const e of evRows) {
    for (const occ of H.occurrences(e.start_date, e.recurrence, gridStart, gridEnd)) {
      eventCounts[occ] = (eventCounts[occ] || 0) + 1;
      if (occ === selected) dayEvents.push({ ...e, occ_date: occ });
    }
  }
  dayEvents.sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));

  const dayTasks = db.prepare(
    'SELECT * FROM tasks WHERE user_id = ? AND due_date = ? ORDER BY due_time IS NULL, due_time, id'
  ).all(uid, selected);

  /* ---- build cells ---- */
  const cells = [];
  for (let d = gridStart; d <= gridEnd; d = H.addDays(d, 1)) {
    const h = HJ.hijriParts(d);
    cells.push({
      ymd: d,
      gregDay: Number(d.slice(8, 10)),
      hijriDay: h.day,
      hijriMonth: h.month,
      inMonth: d >= monthStart && d <= monthEnd,
      isToday: d === today,
      isSelected: d === selected,
      ramadan: h.month === 9,
      events: HJ.eventsFor(d),
      taskCount: taskCounts[d] || 0,
      eventCount: eventCounts[d] || 0,
    });
  }

  const prevAnchor = mode === 'hijri' ? HJ.shiftHijriMonth(anchor, -1) : H.addMonths(monthStart, -1);
  const nextAnchor = mode === 'hijri' ? HJ.shiftHijriMonth(anchor, 1) : H.addMonths(monthStart, 1);
  // the other calendar's prev/next, so both navigations are always available
  const shamsiAnchor = `${anchor.slice(0, 8)}01`;

  res.render('calendar/index', {
    mode, anchor, today, selected, cells,
    titleShamsi, titleHijri,
    prevAnchor, nextAnchor,
    shamsiPrev: H.addMonths(shamsiAnchor, -1),
    shamsiNext: H.addMonths(shamsiAnchor, 1),
    hijriPrev: HJ.shiftHijriMonth(anchor, -1),
    hijriNext: HJ.shiftHijriMonth(anchor, 1),
    todayHijri: HJ.formatHijri(today, req.lang),
    selectedHijri: HJ.formatHijri(selected, req.lang),
    selectedEvents: HJ.eventsFor(selected),
    dayTasks, dayEvents,
    upcoming: HJ.upcomingEvents(today, 8),
  });
});

module.exports = router;
