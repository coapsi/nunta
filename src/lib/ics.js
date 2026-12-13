// Export in calendar (.ics): termenele din checklist, platile si ziua nuntii.
// Se deschide in Google Calendar, Apple Calendar sau Outlook.
const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;');
const day = (iso) => iso.replace(/-/g, '');
const nextDay = (iso) => {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
};

export function downloadIcs(events, filename = 'nunta.ics') {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nunta//RO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Nunta'];
  for (const e of events) {
    if (!e.date) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@nunta`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(e.date)}`,
      `DTEND;VALUE=DATE:${nextDay(e.date)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.notes ? [`DESCRIPTION:${esc(e.notes)}`] : []),
      'BEGIN:VALARM',
      'TRIGGER:-PT15H',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(e.title)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
  a.download = filename;
  a.click();
}
