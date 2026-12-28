export const EXPORT_COLUMNS = ["loanNo", "toolId", "toolName", "memberId", "memberName", "checkedOutOn", "dueOn", "returnedOn", "status", "note"];

export function toCsv(rows) {
  const lines = [EXPORT_COLUMNS.join(",")];
  for (const row of rows) {
    lines.push(EXPORT_COLUMNS.map((c) => (row[c] === null || row[c] === undefined ? "" : String(row[c]))).join(","));
  }
  return lines.join("\n") + "\n";
}
