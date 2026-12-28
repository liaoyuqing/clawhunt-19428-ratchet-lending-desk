// 日期工具（当前版）。馆员反馈 01：跨时区显示早一天。
export function isValidDateLiteral(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

export function spanDays(from: string, to: string): number {
  return Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000);
}

export function validateLoanDates(checkedOutOn: string, dueOn: string): { ok: boolean; field?: string; message?: string } {
  if (!isValidDateLiteral(checkedOutOn)) return { ok: false, field: "checkedOutOn", message: "日期格式不正确" };
  if (!isValidDateLiteral(dueOn)) return { ok: false, field: "dueOn", message: "日期格式不正确" };
  if (spanDays(checkedOutOn, dueOn) < 0) return { ok: false, field: "dueOn", message: "到期日不能早于借出日" };
  return { ok: true };
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
