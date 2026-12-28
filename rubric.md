# 评分 rubric（RATCHET 19428）

verifier：`verifier/run.mjs --app-dir <候选工程> --out <report.json>`，逐条断言见 report.results。

| 组 | 断言数 | 覆盖 | 权重 |
|---|---:|---|---:|
| A-date | 11 | 缺陷 01：纯日历日期、1–28 天、非法输入 422 INVALID_LOAN_DATE、历史不改写、3 个时区一致 | 20 |
| B-return | 10 | 缺陷 02：Idempotency-Key 重放同状态码同响应体、不重复加库存、409 LOAN_ALREADY_RETURNED、404 LOAN_NOT_FOUND、并发只一次成功、恒等式 | 20 |
| C-concurrency | 6 | 缺陷 03：8 抢 1、6 抢 3、无负数、重启后恒等式、混合借还 12 轮 | 20 |
| D-list | 18 | 缺陷 04：游标分页不重不漏、稳定排序、筛选、夹单不挤旧、导出全量/列序/RFC 4180、400 边界 | 20 |
| E-browser | 11 | 缺陷 04 前端与回归：初载 20 行、状态筛选、搜索、下一页、竞态只呈现最后一次、界面归还、时区显示 | 20 |
| **合计** | **56** | 全通过按 100 分计（`ok=true`，exit 0）；任一条失败 `ok=false`，exit 1 | 100 |

判定：`report.ok === true` 且 exit 0 ⇒ 通过。`report.failures` 给出失败 id 与 detail。

对照基线（本仓库 evidence/ 中的原始报告）：
- `reference/`（参考解）→ 56/56，exit 0（`evidence/verify-reference.json`）
- `variants/alt/`（另一种正确实现）→ 56/56，exit 0（`evidence/verify-alt.json`）
- `workspace/`（带缺陷初始工程）→ 34/56，exit 1（`evidence/verify-workspace-baseline.json`）
- 四个 control（不完整/规避实现）→ 均必须 exit 1，详见 `evidence/verify-0*.json`
