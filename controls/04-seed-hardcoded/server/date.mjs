// Pure calendar-date helpers. A loan date is a plain YYYY-MM-DD string and
// must never pass through Date local-time conversion.
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateLiteral(value) {
  if (typeof value !== "string") return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1900 || y > 2999 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function daysBetween(fromLiteral, toLiteral) {
  const a = dateParts(fromLiteral);
  const b = dateParts(toLiteral);
  const ms = Date.UTC(b.y, b.mo - 1, b.d) - Date.UTC(a.y, a.mo - 1, a.d);
  return Math.round(ms / 86400000);
}

function dateParts(s) {
  const m = DATE_RE.exec(s);
  return { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
}

export function validateLoanDates(checkedOutOn, dueOn) {
  if (!isValidDateLiteral(checkedOutOn)) {
    return { ok: false, field: "checkedOutOn", message: "借出日期须为真实存在的 YYYY-MM-DD 日历日期" };
  }
  if (!isValidDateLiteral(dueOn)) {
    return { ok: false, field: "dueOn", message: "到期日须为真实存在的 YYYY-MM-DD 日历日期" };
  }
  const span = daysBetween(checkedOutOn, dueOn);
  if (span < 1 || span > 28) {
    return { ok: false, field: "dueOn", message: "到期日必须比借出日晚 1 到 28 天" };
  }
  return { ok: true };
}
