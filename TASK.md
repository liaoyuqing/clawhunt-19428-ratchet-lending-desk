# 棘轮工具馆 RATCHET 借还台缺陷修复（React + Node，中等）

> 本文件是本题面的权威说明。棘轮工具馆（RATCHET）是虚构的社区工具馆，馆藏、会员、借单、备注等
> 全部为合成数据，不对应任何真实机构、个人或生产系统。
>
> 初始工程在 `workspace/`；参考解（完整修复工程）在 `reference/`；黑盒验收器在 `verifier/`。

## 1. 背景与任务

棘轮工具馆的借还台是一个 React 18 + TypeScript + Vite 前台、Node 22 + Express + SQLite 的
单机应用。馆员在柜台办理：登记借出、办理归还、按状态和关键词筛选借单、翻页查看、导出 CSV。

最近馆员陆续反馈四起问题，全都在现有功能里能复现（见 `BUGS/01–04.md`）。请修复
`workspace/` 工程中的下列四组缺陷，并**保留**原有功能（目录、会员、借单、归还、分页、筛选、
导出、原有字段与界面文案）：

1. **到期日偷跑**：夜间录入的跨月借单在另一时区显示早一天；非法日期也能提交成功。
2. **连点归还多出一件**：同一借单连点/重试「归还」，库存被重复加一。
3. **两台柜台同时借走最后一台**：并发提交借出时库存会被超卖，出现负数。
4. **筛完仍见旧单，导出少一页**：快速切换筛选会显示过期结果；分页有重复或漏行；导出只含当前页。

## 2. 环境与启动

- 技术栈：Node 22（内置 `node:sqlite`）、Express 4、React 18、TypeScript 5、Vite 5。
- 依赖锁定：根目录 `package.json` + `package-lock.json`；在本目录 `workspace/` 下执行：

      npm install
      npm run db:reset
      npm run build
      npm start

  `npm start` 启动 API 与静态页面（同一个 HTTP 服务，端口取环境变量 `PORT`，默认 3010）。
  需要 Node 22 或更高版本；不需要网络凭证、不需要外部数据库或云服务。
- `npm run db:reset` 用 `data/seed.json` 重建 `data/ratchet.db`：10 种工具、16 名会员、36 条
  历史借单（13 条在借、23 条已还）。种子数据固定不变，可重复重置。
- `npm run typecheck` 运行前端 TypeScript 类型检查；`npm run build` 产出 `dist/`；`npm run test:existing` 跑既有回归测试（2 条，初始即通过，修复后必须仍然通过）。
- 数据库文件路径可用环境变量 `RATCHET_DB` 覆盖；测试可以使用临时路径。

## 3. 数据模型

- `tools`：`id`, `name`, `category`, `location`, `total_copies`, `available_copies`。
- `members`：`id`, `name`, `tier`。
- `loans`：`loan_no`, `tool_id`, `member_id`, `checked_out_on`, `due_on`, `returned_on`,
  `status`（`on_loan` | `returned`）, `note`, `created_at`。
- API 返回的借单对象字段：`loanNo`, `toolId`, `toolName`, `memberId`, `memberName`,
  `checkedOutOn`, `dueOn`, `returnedOn`, `status`, `note`, `createdAt`。
- 恒等式：对每个工具，`availableCopies`（`available_copies`）+ 该工具 `status="on_loan"` 的
  借单数 = `totalCopies`。任何时刻都不得为负。

## 4. 必须满足的契约

### 4.1 日期（缺陷 01）

- `checkedOutOn`、`dueOn` 是纯 `YYYY-MM-DD` **日历日期字面量**，不是时间戳。
  读取、校验、显示都不能经过 `Date` 的本地时区换算；服务器时区改变、浏览器时区改变，同一输入的
  日期字面量必须原样不变（例如 `2026-10-31` 不能变成 `2026-10-30`）。
- 必须是真实存在的日历日期（`2026-02-30` 非法），格式必须是 `YYYY-MM-DD`。
- `dueOn` 必须比 `checkedOutOn` 晚 **1 到 28 天**（含 1 和 28）；同日、更早、超过 28 天均非法。
- 非法日期：`POST /api/loans` 返回 HTTP **422**，响应 JSON 的 `code` 为 `INVALID_LOAN_DATE`，
  `field` 指出 `checkedOutOn` 或 `dueOn`；前端在对应字段旁显示错误提示。
- 历史借单的日期字面量不得改写。

### 4.2 归还与幂等（缺陷 02）

- `POST /api/loans/:loanNo/return`。（可选 body 字段 `returnedOn`：`YYYY-MM-DD`；省略时用当日。）
- 请求带 `Idempotency-Key` 头时：同一借单、同一 key 的**重放**必须返回与首次完全相同的 HTTP
  状态码和响应体（逐字节相同），并且库存只加一次。
- 不同 key（或没有 key）的并发归还：只能有一次成功（200），其余一律 **409** 且 `code` 为
  `LOAN_ALREADY_RETURNED`；不得重复加库存。
- 不存在的借单：**404**，`code` `LOAN_NOT_FOUND`。
- 实现须用数据库事务、唯一约束与保存的回执共同保证「恰好一次」。

### 4.3 并发借出（缺陷 03）

- `POST /api/loans`（body：`toolId`, `memberId`, `checkedOutOn`, `dueOn`, 可选 `note`）
  必须**原子**地校验并扣减 `availableCopies`。
- 并发 N 个请求抢同一工具剩余 M 件：恰好 M 个成功（**201**），其余 **409**，`code`
  `NO_AVAILABLE_COPY`。`availableCopies` 永不为负。
- 没有可借件（0 件）时 `POST /api/loans` 返回 409 `NO_AVAILABLE_COPY`。
- 并发借还混合、以及**重启服务**之后，每个工具仍满足「可借数 + 在借单数 = 总件数」。

### 4.4 列表、筛选、分页与导出（缺陷 04）

- `GET /api/loans?status=&q=&limit=&cursor=` 返回 `{ items, total, limit, nextCursor }`。
- 排序必须**唯一稳定**：按 `createdAt` 与 `loanNo` 的字典序（升序升序）全序排列。同一时刻的
  多条借单也要有确定次序。
- 游标分页：`limit` 1–100（默认 20），用响应返回的 `nextCursor` 逐页走完应**不重不漏**；
  在翻页途中插入新借单，不会挤掉旧借单（不会出现重复行）。`limit` 非法或 `cursor` 非法
  返回 **400**。
- `status`：`all`（缺省）|`on_loan`|`returned`，其他值 400。`q` 按借单号、工具名、会员名
  做大小写不敏感的子串匹配，并与 status 同时生效。
- `GET /api/loans/export?status=&q=` 返回符合当前筛选的**全部**记录（不是当前页）。
  列序固定为：`loanNo,toolId,toolName,memberId,memberName,checkedOutOn,dueOn,returnedOn,status,note`。
  带逗号、引号、换行的字段按 RFC 4180 转义（双引号翻倍、整字段加引号）。
- 前端（React）：快速切换状态/搜索时**只呈现最后一次筛选**的结果——取消旧请求或丢弃过期回包；
  借出/归还后刷新最新的可借数与列表状态；原来的状态筛选、搜索、分页、归还按钮、新建借单仍可用。

## 5. 验收

- `verifier/` 为独立黑盒验收器，不读取实现源码，只通过 HTTP API 与真实浏览器（Playwright）
  观察。运行：

      cd verifier && npm install
      node verifier/run.mjs --app-dir ../reference --out report.json

  exit 0 = 全部断言通过；exit 1 = 有失败（report.failures 列出）；exit 2 = 用法错误。
- 评分 rubric 见 `rubric.md`：A-date、B-return、C-concurrency、D-list、E-browser 共 56 条
  核心断言，全部通过才算合格。
- 题包还包含 `controls/`（四份应当被同一 verifier 判败的不完整/规避实现）与 `variants/alt/`
  （一份应当全部通过的另一种正确实现）。
