# BUG-03 两台柜台同时借走最后一台

**报告人**：馆员 佟师傅
**现象**：周末两台柜台同时给同一个工具（只剩 1 件的 T-010）办借出，两台机器都提示成功了。
查库存 T-010 的 availableCopies 变成了负数，借单却有两张。可用数 0 的 T-004 也能偶尔
被借出去成功。

**复现**：
1. 重置数据库；`POST /api/loans` 对 T-010（availableCopies=1）同时并发 8 个请求；
2. 结果 8 个 201，availableCopies = -7（应为 1 个 201、7 个 409 NO_AVAILABLE_COPY）。
3. 或：`POST /api/loans` 对 T-004（availableCopies=0）→ 返回 201（应为 409）。

**期望**：`POST /api/loans` 原子地校验并扣减；并发只成功可借数份，其余 409
`NO_AVAILABLE_COPY`；可借数永不为负；混合借还与重启后仍满足
「可借数 + 在借单数 = 总件数」。
