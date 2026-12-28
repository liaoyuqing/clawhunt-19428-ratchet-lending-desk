# BUG-02 连点归还多出一件

**报告人**：馆员 小洛
**现象**：借单 L-2026-0021（工具 T-002）归还时网络慢，我连点了两下「归还」，结果 T-002 的可借数
从 1 变成了 2、又变成 3——多出了一件。重试（带同一个 Idempotency-Key）也会把库存再加一遍；
已经归还过的单再 POST 一次还是 200。

**复现**：
1. `GET /api/tools` 记下 T-002 的 availableCopies（1）；
2. `POST /api/loans/L-2026-0021/return` 带 `Idempotency-Key: abc-1` → 200，availableCopies 2；
3. 同一 key 再发一次 → 200，availableCopies 3（应为 2）。
4. 不带 key 再发 → 200（应为 409 LOAN_ALREADY_RETURNED）。

**期望**：同 key 重放必须返回首次相同的状态码与响应体且不重复加库存；不同 key 的并发归还
只能一个 200，其余 409 `LOAN_ALREADY_RETURNED`；未知借单 404 `LOAN_NOT_FOUND`；
事务 + 唯一约束 + 回执保证恰好一次。
