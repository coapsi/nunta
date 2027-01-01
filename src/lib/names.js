// Numele așa cum apare pe invitație. În aplicație lista are și însemnări ca „+ 1 poate” sau „(copil)”,
// pe care invitatul nu trebuie să le vadă.
export function inviteName(raw) {
  return String(raw || '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/\s*\+\s*\d+.*$/, '')
    .replace(/\s*[+&]\s*/g, ' și ')
    .replace(/ si /g, ' și ')
    .replace(/\s+/g, ' ')
    .trim();
}
