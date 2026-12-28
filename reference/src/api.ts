import type { LoanPage, ToolView, MemberView } from "./types";

export class ApiFailure extends Error {
  status: number;
  code: string;
  field?: string;
  constructor(status: number, code: string, message: string, field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

async function readJson(res: Response) {
  const text = await res.text();
  try { return JSON.parse(text); } catch { return null; }
}

export async function fetchLoans(opts: { status: string; q: string; limit: number; cursor: string | null; signal?: AbortSignal }): Promise<LoanPage> {
  const p = new URLSearchParams();
  if (opts.status && opts.status !== "all") p.set("status", opts.status);
  if (opts.q.trim()) p.set("q", opts.q.trim());
  p.set("limit", String(opts.limit));
  if (opts.cursor) p.set("cursor", opts.cursor);
  const res = await fetch("/api/loans?" + p.toString(), { signal: opts.signal });
  const data = await readJson(res);
  if (!res.ok) throw new ApiFailure(res.status, data?.code || "ERROR", data?.message || "加载失败", data?.field);
  return data as LoanPage;
}

export async function fetchTools(): Promise<ToolView[]> {
  const res = await fetch("/api/tools");
  const data = await readJson(res);
  return data?.items || [];
}

export async function fetchMembers(): Promise<MemberView[]> {
  const res = await fetch("/api/members");
  const data = await readJson(res);
  return data?.items || [];
}

export async function returnLoan(loanNo: string, idemKey: string): Promise<{ status: number; body: any }> {
  const res = await fetch("/api/loans/" + encodeURIComponent(loanNo) + "/return", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
    body: JSON.stringify({})
  });
  const data = await readJson(res);
  return { status: res.status, body: data };
}

export async function createLoan(payload: { toolId: string; memberId: string; checkedOutOn: string; dueOn: string; note?: string }): Promise<{ status: number; body: any }> {
  const res = await fetch("/api/loans", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await readJson(res);
  return { status: res.status, body: data };
}

export function exportUrl(status: string, q: string): string {
  const p = new URLSearchParams();
  if (status && status !== "all") p.set("status", status);
  if (q.trim()) p.set("q", q.trim());
  return "/api/loans/export?" + p.toString();
}
