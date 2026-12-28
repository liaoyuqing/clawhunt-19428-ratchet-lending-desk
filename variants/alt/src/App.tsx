import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LoanPage, ToolView, MemberView } from "./types";
import { fetchLoans, fetchTools, fetchMembers, returnLoan, createLoan, exportUrl, ApiFailure } from "./api";
import { validateLoanDates, formatDate } from "./dates";

export default function App() {
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(20);
  const [cursor, setCursor] = useState<string | null>(null);
  const [page, setPage] = useState<LoanPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tools, setTools] = useState<ToolView[]>([]);
  const [members, setMembers] = useState<MemberView[]>([]);

  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback((cur: string | null) => {
    const seq = ++requestSeq.current;
    if (abortRef.current) abortRef.current.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    fetchLoans({ status, q, limit, cursor: cur, signal: ac.signal })
      .then((data) => { if (seq === requestSeq.current) { setPage(data); setError(""); } })
      .catch((e: any) => { if (e?.name === "AbortError") return; if (seq === requestSeq.current) setError(e?.message || "加载失败"); })
      .finally(() => { if (seq === requestSeq.current) setLoading(false); });
  }, [status, q, limit]);

  useEffect(() => { setCursor(null); load(null); }, [status, q, limit, load]);
  useEffect(() => { fetchTools().then(setTools).catch(() => {}); fetchMembers().then(setMembers).catch(() => {}); }, []);

  const onReturn = async (loanNo: string) => {
    const key = "ui-" + loanNo + "-" + Date.now();
    const out = await returnLoan(loanNo, key);
    if (out.status === 200) { load(cursor); fetchTools().then(setTools).catch(() => {}); }
    else setError(out.body?.message || "归还失败");
  };

  return (
    <main>
      <h1>棘轮工具馆 RATCHET · 借还台</h1>
      <p className="sub">社区工具馆借还登记。所有数据为演示用合成数据。</p>

      <section className="panel filters" aria-label="筛选">
        <label className="field">状态
          <select aria-label="状态筛选" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">全部</option>
            <option value="on_loan">在借</option>
            <option value="returned">已还</option>
          </select>
        </label>
        <label className="field">搜索
          <input aria-label="搜索借单" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="field">每页
          <select aria-label="每页数量" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
          </select>
        </label>
        <a href={exportUrl(status, q)} download>导出当前筛选 CSV</a>
      </section>

      {error ? <p role="alert" className="err">{error}</p> : null}

      <section className="panel">
        <div className="bar">共 {page?.total ?? 0} 条 {loading ? "（加载中…）" : ""}</div>
        <table aria-label="借单列表">
          <thead><tr>
            <th>借单号</th><th>工具</th><th>会员</th><th>借出日期</th><th>到期日</th><th>归还日期</th><th>状态</th><th>操作</th>
          </tr></thead>
          <tbody>
            {page?.items.map((it) => (
              <tr key={it.loanNo} data-loan-no={it.loanNo}>
                <td>{it.loanNo}</td><td>{it.toolName}</td><td>{it.memberName}</td>
                <td>{formatDate(it.checkedOutOn)}</td><td>{formatDate(it.dueOn)}</td><td>{formatDate(it.returnedOn)}</td>
                <td><span className={"pill " + it.status}>{it.status === "on_loan" ? "在借" : "已还"}</span></td>
                <td>{it.status === "on_loan" ? <button onClick={() => onReturn(it.loanNo)}>归还</button> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="pager">
          <button onClick={() => { setCursor(null); load(null); }} disabled={!cursor}>第一页</button>
          <button onClick={() => { if (page?.nextCursor) { setCursor(page.nextCursor); load(page.nextCursor); } }} disabled={!page?.nextCursor}>下一页</button>
        </div>
      </section>

      <NewLoan tools={tools} members={members} onCreated={() => load(cursor)} />
    </main>
  );
}

function NewLoan({ tools, members, onCreated }: { tools: ToolView[]; members: MemberView[]; onCreated: () => void }) {
  const [toolId, setToolId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [checkedOutOn, setCheckedOutOn] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [msg, setMsg] = useState("");
  const [fieldErr, setFieldErr] = useState<any>({});

  const submit = async () => {
    const v = validateLoanDates(checkedOutOn, dueOn);
    if (!v.ok) { setFieldErr({ [v.field || "dueOn"]: v.message }); setMsg("日期不合法"); return; }
    setFieldErr({});
    const out = await createLoan({ toolId, memberId, checkedOutOn, dueOn });
    if (out.status === 201) { setMsg("已创建 " + out.body.loan.loanNo); onCreated(); }
    else { setMsg(out.body?.message || "创建失败"); setFieldErr(out.body?.field ? { [out.body.field]: out.body.message } : {}); }
  };

  return (
    <section className="panel" aria-label="新建借单">
      <h2>新建借单</h2>
      <div className="filters">
        <label className="field">工具<select aria-label="新借单工具" value={toolId} onChange={(e) => setToolId(e.target.value)}>
          <option value="">请选择</option>
          {tools.map((t) => <option key={t.id} value={t.id}>{t.name}（可借 {t.availableCopies}）</option>)}
        </select></label>
        <label className="field">会员<select aria-label="新借单会员" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          <option value="">请选择</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>
        <label className="field">借出日期<input type="date" aria-label="借出日期" value={checkedOutOn} onChange={(e) => setCheckedOutOn(e.target.value)} /></label>
        <span className="err" data-field-error="checkedOutOn">{fieldErr.checkedOutOn || ""}</span>
        <label className="field">到期日<input type="date" aria-label="到期日" value={dueOn} onChange={(e) => setDueOn(e.target.value)} /></label>
        <span className="err" data-field-error="dueOn">{fieldErr.dueOn || ""}</span>
        <button onClick={submit}>创建借单</button>
      </div>
      <div className="bar" role="status">{msg}</div>
    </section>
  );
}
