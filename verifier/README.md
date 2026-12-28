# RATCHET 19428 独立 verifier

黑盒验收：只通过 HTTP API 与真实浏览器（Playwright，Chromium）观察候选工程，不 import 候选源码。

## 运行

    npm install --prefix verifier           # 安装 playwright-core
    node verifier/run.mjs --app-dir <候选工程目录> --out <report.json>

- `--app-dir` 指向含 package.json 的候选工程（reference/ 或 variants/alt/ 或 workspace/）。
- 需要本机有可启动的 Chromium；可用环境变量 `RATCHET_CHROMIUM` 指定可执行文件。
- 退出码 0 = 全部通过；1 = 有失败（report.failures 列出）；2 = 用法错误。
- `--no-browser` 只跑 HTTP 套件（用于快速冒烟；正式验收不要加）。

## 套件与计数

- A-date（11 条）：日历日期纯字面量、1–28 天范围、5 组非法输入（同日、29 天、02-30、斜杠格式、更早）、历史数据不改写、UTC/洛杉矶/东京三个时区下同一请求的日期字面量一致。
- B-return（10 条）：Idempotency-Key 重放同状态码同响应体、不重复加库存、409 LOAN_ALREADY_RETURNED、404 LOAN_NOT_FOUND、5 路并发归还只有一次成功。
- C-concurrency（6 条）：8 路并发抢 1 件、6 路并发抢 3 件、库存永不为负、重启后恒等式成立、混合借还 12 轮。
- D-list（18 条）：稳定游标分页（不重不漏）、状态/关键词筛选、夹入新单不挤走旧单、导出全量、列序、RFC 4180 引号、非法 limit/cursor 400。
- E-browser（11 条）：页面初载、状态筛选、搜索、下一页、快速切换竞态只呈现最后一次、界面归还、日期显示。
- 合计 56 条核心断言（chromium 不可用则 E00 记 1 条失败）。
