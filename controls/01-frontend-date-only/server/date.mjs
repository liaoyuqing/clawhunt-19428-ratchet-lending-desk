// 日期工具（当前版）。馆员反馈 01：夜间录入的跨月借单在另一时区会早一天。
export function isValidDateLiteral(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

export function daysBetween(fromLiteral, toLiteral) {
  return Math.round((Date.parse(toLiteral) - Date.parse(fromLiteral)) / 86400000);
}

export function validateLoanDates(checkedOutOn, dueOn) {
  const a = Date.parse(checkedOutOn);
  const b = Date.parse(dueOn);
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return { ok: false, field: "checkedOutOn", message: "日期格式不正确" };
  }
  if (b < a) return { ok: false, field: "dueOn", message: "到期日不能早于借出日" };
  return { ok: true };
}
