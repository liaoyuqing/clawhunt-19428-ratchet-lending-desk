# RATCHET 19428 — 棘轮工具馆借还台缺陷修复题包

本仓库是一道 **React + Node 缺陷修复**评估题（中等难度）的完整题包，全部场景与数据为原创虚构、纯合成。

## 目录

| 路径 | 内容 |
|---|---|
| `TASK.md` | 任务说明（权威题面、数据模型、契约） |
| `BUGS/01-04.md` | 馆员反馈的四份缺陷报告（现象、复现、期望） |
| `rubric.md` | 评分 rubric（56 条断言、权重与判定） |
| `workspace/` | 初始工程：带四个缺陷、依赖锁文件、合成种子数据（**起点**） |
| `reference/` | 参考解：完整修复工程（全部 56 条断言通过） |
| `verifier/` | 独立黑盒验收器（HTTP API + Playwright 真实浏览器） |
| `variants/alt/` | 另一种正确实现（SQLite 触发器 + 追加流水） |
| `controls/01-04/` | 四个不完整/规避实现（必须被 verifier 判败） |
| `evidence/` | 原始实跑报告（JSON）与摘要 |
| `docs/wireframe-ratchet-counter.svg` | 原创柜台线框（界面线框） |
| `PROVENANCE.md` | 来源与授权说明 |
| `THIRD_PARTY_NOTICES.md` | 第三方依赖许可证清单 |
| `LICENSE` | 本仓库自有内容许可（代码 MIT，文档与数据 CC BY 4.0） |

## 快速开始（跑参考解）

    cd reference
    npm install
    npm run db:reset
    npm run build
    npm start            # 端口：环境变量 PORT，默认 3010

## 跑 verifier（对任一候选工程）

    cd verifier
    npm install
    node run.mjs --app-dir ../reference --out report-reference.json   # 预期 exit 0，56/56

- `--app-dir` 必须指向含 `package.json` 的候选工程（已 build 出 `dist/`）。
- 浏览器需要本机 Chromium；用 `RATCHET_CHROMIUM` 环境变量可指定可执行路径。
- `--no-browser` 只跑 HTTP 组（A–D 45 条），正式验收不要加。
- 退出码：0 = 全部通过；1 = 有失败；2 = 用法错误。

完整性清单：`node verifier/manifest.mjs` 核对题包入口、种子与摘要，退出 0 并写 `evidence/manifest.json`。

## 基线结果（本仓库 evidence/ 的原始报告）

| 候选 | 断言 | 结果 | 文件 |
|---|---:|---|---|
| `reference/` | 56/56 | exit 0，通过 | `evidence/verify-reference.json` |
| `variants/alt/` | 56/56 | exit 0，通过 | `evidence/verify-alt.json` |
| `workspace/` | 34/56 | exit 1，失败 | `evidence/verify-workspace-baseline.json` |
| `controls/01-frontend-date-only/` | 53/56 | exit 1，失败（A04 A05 A07） | `evidence/verify-01-frontend-date-only.json` |
| `controls/02-serial-ok-concurrency/` | 51/56 | exit 1，失败（C02-C06） | `evidence/verify-02-serial-ok-concurrency.json` |
| `controls/03-single-return-only/` | 52/56 | exit 1，失败（B04 B05 B07 B10） | `evidence/verify-03-single-return-only.json` |
| `controls/04-seed-hardcoded/` | 34/52 | exit 1，失败（18 条） | `evidence/verify-04-seed-hardcoded.json` |

（控制版 04 在进入部分断言前就破坏了前置条件，报告条数 52 属 verifier 正常行为。）

## 来源与授权

全部原创：见 `PROVENANCE.md` 与 `THIRD_PARTY_NOTICES.md`。无真实数据、无凭证、无个人隐私。
