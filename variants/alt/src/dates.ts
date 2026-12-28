// 纯日历日期：只按 YYYY-MM-DD 字符串处理，不经过 Date 的时区换算。
export function isValidDateLiteral(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (y < 1900 || y > 2999 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function spanDays(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

export function validateLoanDates(checkedOutOn: string, dueOn: string): { ok: boolean; field?: string; message?: string } {
  if (!isValidDateLiteral(checkedOutOn)) return { ok: false, field: "checkedOutOn", message: "借出日期须为真实存在的 YYYY-MM-DD 日历日期" };
  if (!isValidDateLiteral(dueOn)) return { ok: false, field: "dueOn", message: "到期日须为真实存在的 YYYY-MM-DD 日历日期" };
  const span = spanDays(checkedOutOn, dueOn);
  if (span < 1 || span > 28) return { ok: false, field: "dueOn", message: "到期日必须比借出日晚 1 到 28 天" };
  return { ok: true };
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  return value;
}
