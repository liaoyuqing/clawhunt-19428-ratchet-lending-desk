# 19428 独立静态复核报告（RATCHET 借还台）

- **复核日期**：2026-12-29（Asia/Shanghai）。
- **复核身份**：delivery-19428 题包独立复核工程师；未参与题包实现，也未参与 verifier 编写。
- **复核方式**：纯静态阅读；**未运行 npm、node、测试、服务或浏览器，未执行 verifier**。
- **允许边界**：只读 `TASK.md`、`rubric.md`、`BUGS/01–04.md`、`workspace/` 公开源码与 seed、`verifier/run.mjs`、`verifier/lib/**`、`verifier/README.md`，并读取 `verifier/package.json` 确认运行依赖。未打开或引用 `reference/`、`variants/`、`controls/`、`evidence/` 中的任何文件内容。
- **写入边界**：仅新增本文件 `review/independent-review.md`；未修改任何代码或题包其它文件。
- **重要声明**：**本报告是纯静态复核，不构成动态实跑签核，也不确认任何 56/56、exit 0 或基线得分。**

## 1. 读取的文件与 SHA-256

以下哈希在本次复核期间计算；报告文件本身不在表中。

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `TASK.md` | 7100 | `081ce8892dd33eccddf0cf2eab22edf84e7e6efce505da1c6de5576850163a2c` |
| `rubric.md` | 1629 | `7683c28da5d572c7af482409aca365e5ed9187cc6070ad208b06987253dd14f9` |
| `BUGS/01-due-date-drift.md` | 1142 | `c1730c198f30be7cbce5ed239954915129d3f1621b2cf6353bc9cc921820d1d6` |
| `BUGS/02-return-miscount.md` | 962 | `ee752ed2f6a36c7f481d0b8b8eebe321754797f961c3db44518f37400a5f652b` |
| `BUGS/03-last-copy-oversell.md` | 871 | `f568b7f5f9fb0a9a6cc16c0d29819edf2b6b64cf0c7ff6b59cf47bc8a3ad744b` |
| `BUGS/04-filter-stale-export-page.md` | 1158 | `7d5f8711769343befc5b73e429ae2f88742f15133f8a0f4ebfa463fbf7771742` |
| `verifier/README.md` | 1663 | `f4bb1ec946a13f3689d796378cc0972f7175c2f1a50d7e38460c6e592c03a983` |
| `verifier/run.mjs` | 24990 | `b16e1b639baebc45149bc7379f7adcb519fc83668a873aa559de59df5764bfe0` |
| `verifier/lib/checker.mjs` | 442 | `79233da30c4705621edc1388c70afe385c19e2bee21030fea41e6fb290708a91` |
| `verifier/lib/harness.mjs` | 3230 | `6010cd75bd0ebacf051fadadaa7b91e3c9dcdff9beacb3580183336d36efe129` |
| `verifier/package.json` | 242 | `c2e8163ad519d00d307f382d6182f64e349f9a753104f2e8c7a34aaa093e7196` |
| `workspace/package.json` | 601 | `841d4aa85b74c28cb80d2a6a9d4ccf7303cb86d5537ca3f149f38c602af17061` |
| `workspace/tsconfig.web.json` | 345 | `5d6d25a3d722061a2f2ab2369df6f89cabf22a4e1ce341180b71046657777f09` |
| `workspace/vite.config.ts` | 183 | `cf2c06d383f109cc1524cf23c813ab363854e1027ce8624877f0421d9373b3ca` |
| `workspace/index.html` | 326 | `e92cecc6c7dfab45551c58c4580d014577b9ad8e4de12c6fb6beb8814905eb13` |
| `workspace/server/main.mjs` | 414 | `08625439af0b7d25ccf7da46e8a8b0637a42080e3a8bb327fd876c5377ab8cf9` |
| `workspace/server/app.mjs` | 2641 | `ccc4143daa85b370bf44aa793758af1fa950c12372412e7948e4d80c7d116311` |
| `workspace/server/repo.mjs` | 5495 | `e76c9dd479621e9f487d5e1120d15edc8c0ac5cdf1dd28a05b6975fb34e22481` |
| `workspace/server/csv.mjs` | 408 | `e2c1a29fa929842be13e9f3582ef2935667a3d881cd9007f80115b7d0c327a2f` |
| `workspace/server/date.mjs` | 744 | `5a5ea75797467ea063c78dc672676d1c374ebda5c2e91c31e5eafc857cbb9cba` |
| `workspace/server/db.mjs` | 425 | `2d822d4a1f466e9c1d8ac3ad93b167823a553e5cee12023489acaf9c308c2a66` |
| `workspace/server/schema.sql` | 1003 | `6a465d64fe4ffac470f888031340ef336518bf2371ed3f0f0b8745131625d0a0` |
| `workspace/scripts/reset-db.mjs` | 1578 | `df8ef7f7f210dd299d69d8ce631dd3dd1dc6a10e3feb7ad6acaab5b72f33b520` |
| `workspace/src/App.tsx` | 6524 | `c21f0033fc69b4dc035f83342f5959541d63266307f4e9d6e16b959ca9f1bbba` |
| `workspace/src/api.ts` | 2522 | `1ac2a55ecbe9cb0cf71288a6e4833ea149db58520bfa0ab7d3ee24ffdcd44e5b` |
| `workspace/src/dates.ts` | 1097 | `6889c8d0cb221dc36fe26e1780bdb34e72b043717b3211d9d6c5a484af953b44` |
| `workspace/src/types.ts` | 652 | `42bcdf576d45eaa1282c85afb777ac44dfde8cbc7e69944b8b14b8e26ebdafca` |
| `workspace/src/main.tsx` | 237 | `a80dcb91da9f1dd02e8b64c31d056e8b5894c2e08efe3500d2ef03f996293d30` |
| `workspace/src/styles.css` | 1049 | `93899272a77e015059c45af2843e85b735a6f2ed03c33d94650b9d1aef66a398` |
| `workspace/data/seed.json` | 13760 | `cc89e77b18765b63922cc513af97553dde798c0c8ac7ce2347b3801910c33b6d` |

## 2. 断言计数核查

静态枚举 `verifier/run.mjs` 的 `chk.add` 共 59 处：56 个核心断言 ID，加 2 处 `E00` 回退和 1 处 `E99` 回退。56 个核心 ID 无重复，分布与 rubric 一致：A=11（A01–A09、A10-America、A10-Asia）、B=10、C=6、D=18、E=11。正常路径下总数确为 56；`--no-browser` 时 E 组全部跳过（见问题 V-10）。

## 3. 覆盖矩阵（TASK 契约 → 断言）

行号均指 `verifier/run.mjs`；TASK 行号指 `TASK.md`。

| TASK 契约与子要求 | 对应断言（行号） | 静态判断 |
|---|---|---|
| 4.1 纯日历字面量；跨月 2026-10-31→2026-11-01；服务器时区变化 | A02（60）、A10-America/A10-Asia（86–93）；A01（57）作总数健全性 | 覆盖主路径；UTC、洛杉矶、东京均测创建返回，历史读取主要在 UTC |
| 4.1 真实日历日、YYYY-MM-DD、晚 1–28 天边界、非法 422 INVALID_LOAN_DATE | A02（60）1 天、A03（63）28 天、A04（66）同日、A05（69）29 天、A06（72）02-30、A07（75）斜杠格式、A08（78）更早 | 覆盖；非法输入实际只有 A04–A08 共 5 个请求 |
| 4.1 `field` 指出 checkedOutOn 或 dueOn；前端字段旁提示；历史不改写 | 仅 A04（66）检查 `field === dueOn`；A09（82）只查 L-2026-0001；E 组无新建借单日期错误 UI | 部分覆盖；field 仅一个方向，前端错误提示无断言 |
| 4.2 归还接口；`returnedOn` 可选、省略用当日 | B01（105）只查 200 与 status；B09（138）只查已有 returnedOn 的格式 | 部分覆盖；默认当日、显式传入、非法 returnedOn 均未测 |
| 4.2 同 key 重放同状态码同响应体、库存只加一次（顺序） | B01–B04（105–114）、B08（133） | 顺序重放覆盖充分（原始响应文本逐字比较） |
| 4.2 同 key 并发重放、重启后重放/回执持久化 | 无 | **缺口** |
| 4.2 不同 key/无 key 并发：只一个 200，其余 409 LOAN_ALREADY_RETURNED；重复加库存禁止 | B07（124–129）、B05（117）无 key 重复、B10（141）恒等式 | 主要路径覆盖（5 路并发、不同 key） |
| 4.2 不存在借单 404 LOAN_NOT_FOUND；事务+唯一约束+回执保证恰好一次 | B06（120）；B07、B10 间接验证 | 404 覆盖面直接；持久化/唯一约束仅行为间接验证 |
| 4.3 原子校验并扣减；N 抢 M 只成功 M 个；0 件 409 NO_AVAILABLE_COPY；非负 | C01（152）0 件、C02（158）8 抢 1、C03（164）6 抢 3、C04（168）非负/恒等式 | 覆盖主路径 |
| 4.3 并发借还混合、重启后恒等式 | C04、C05（174）重启、C06（192）12 轮借还 | 重启覆盖；C06 实为串行借后还，不是并发混合，且不检查归还响应状态 |
| 4.4 列表响应 `{items,total,limit,nextCursor}` | A01（57）、D01（203）、D02（205–213） | 使用 items/total/nextCursor；`limit` 字段本身未断言 |
| 4.4 唯一稳定排序：createdAt、loanNo 字典序升序升序；同刻有确定次序 | D03（215–219）接受升序**或降序**；E03（299）间接 | 放水：D03 允许降序；seed 的 36 个 createdAt 全不相同，loanNo 同刻次序未测 |
| 4.4 limit 1–100（默认 20）；游标逐页不重不漏；中途插入不挤旧；非法 limit/cursor 400 | D01（203）、D02（205–213）、D09（240）、D10（242）、D17（263）、D18（265）；E01（296）默认 20、E07（323）下一页 | 基本遍历覆盖；边界 0/101/1/100 未测；D09 只测当前时间新单插到尾部，不能证明键集游标 |
| 4.4 status all/on_loan/returned，其他 400；q 按借单号/工具名/会员名，大小写不敏感子串；与 status 同时生效 | D04（222）、D05（224）、D06（226–228）、D07（230–231） | 部分覆盖；无非法 status、无会员名匹配、无大小写混合、无 status+q 组合 |
| 4.4 导出符合当前筛选的全部记录；固定 10 列；逗号/引号/换行按 RFC 4180 | D11（249）全量条数、D12（250）表头、D13（252）与全量条数相等、D14（255）解析回引号、D15（256）原始双引号、D16（258–260）status 筛选条数 | 部分覆盖；无 q 导出、无换行 fixture、D13/D16 仅比条数不比行内容 |
| 4.4 前端快速切换状态/搜索只呈现最后一次结果 | E08（329–340）仅状态竞态 | 仅状态，无搜索竞态；只查最终 DOM，不验证延迟请求确已发出 |
| 4.4 前端借出/归还后刷新最新可借数与列表状态 | E09（344–357）仅查列表移除与已还 pill | 未检查可借数刷新 |
| §1/4.4 回归：目录、会员、新建借单、导出、分页、筛选、归还、原有字段与文案 | E01–E07、E09、E11；B/C/D 间接用 /api/tools；A 用 /api/loans | 部分覆盖；无 `/api/members` 断言、无浏览器新建借单/日期字段提示、无导出链接、无每页数量/第一页按钮回归 |

## 4. 发现的问题（按严重度）

### 中

**V-01 筛选、导出与 400 边界的明确契约缺测。**
- TASK 4.4（`TASK.md:84–94`）要求：非法 status 返回 400；q 对借单号、工具名、会员名大小写不敏感且与 status 同时生效；导出支持 `?status=&q=`；含换行的字段按 RFC 4180 转义。
- 实际测试：D06（226–228）只搜工具名“棘轮扳手”，D07（230–231）只搜大写借单号；无会员名、无小写/混合大小写、无 status+q；D17/D18（262–265）只测 `limit=abc`、`cursor=@@@`，无非法 status 及 limit 0/101；导出只有 D16 的 `status=on_loan`（258–260），无 q；seed 的 note 最长 15 字符且不含换行，因此 RFC 4180 的换行分支没有被激发。
- 影响：候选即使漏做“忽略大小写”“会员名匹配”“status 与 q 叠加”“非法 status 400”“导出 q 筛选”“换行字段转义”，仍可能通过全部 56 条。这是对已写明契约的放水，不是风格问题。

**V-02 浏览器组未覆盖新建借单、日期字段提示、可借数刷新及搜索竞态。**
- TASK 4.1（`TASK.md:59–60`）要求前端在对应字段旁显示错误提示；4.4（`TASK.md:95–96`）要求快速切换状态/**搜索**只呈现最后一次结果、借出/归还后刷新最新可借数、新建借单仍可用；§1（`TASK.md:13–15`）要求保留会员等原有功能。
- E 组（296–372）只有初载、总数、日期可见、状态筛选、搜索、下一页、状态竞态、界面归还、一次 Tab、LA 时区显示。没有提交新建借单、没有非法日期表单断言、没有检查新建工具下拉中的 availableCopies 刷新、没有浏览器导出，也没有 `/api/members` 的直接断言。E08（329–340）只制造状态筛选竞态，不制造搜索竞态；E09（344–357）只查列表状态。
- 影响：前端“新建借单不可用”“日期错误不显示在字段旁”“归还后库存不刷新”“搜索竞态旧回包覆盖”等回归都可带病通过 E 组。

**V-03 归还幂等的并发同 key、重启后重放及 returnedOn 未验证。**
- TASK 4.2（`TASK.md:65–71`）要求同借单同 key 重放同状态码同响应体、恰好一次，并以事务、唯一约束、保存的回执保证。
- B 组（104–141）只有 B03/B04 顺序重放和 B08 顺序重放胜者 key；B07 是 5 个**不同** key 的并发；没有同 key 并发回放，也没有重启服务后重放同一把 key、检查回执仍在。B01/B09 不验证省略 returnedOn 时等于当日，也不验证显式 returnedOn 被采用或拒绝非法格式。
- 影响：以内存 Map 保存回执、进程重启即丢回执的实现，或并发同 key 时第二个请求得到 409/500 的实现，仍可能通过 B 组全部断言。

**V-04 D03 接受降序，且同刻 loanNo 次序未测，与 TASK 升序升序契约不符。**
- TASK 4.4（`TASK.md:85–86`）明确升序升序并强调同一时刻的确定次序；D03（215–219）的判定是 `asc || desc`。
- 静态检查 `workspace/data/seed.json`：36 条借单的 createdAt 有 36 个不同值，无同刻记录，因此 loanNo 作为第二排序键从未被触发。
- 附带的自洽问题：E03（299）要求首屏 20 行中出现 `2026-09-25`；按 seed 降序排列的前 20 条均不含该日期。也就是说 D03 放过降序，而 E03 会拒绝降序，同一 verifier 内标准不一致。它不会让真正违反升序的实现最终全过，但 D03 自身是误判。

**V-05 E 组绑定未在 TASK 声明的 DOM 细节，存在误杀正确前端实现的风险。**
- TASK 只要求保留原有功能、字段和界面文案（`TASK.md:13–15,95–96`），并未声明必须保留 `data-loan-no` 属性、`.pill` 类名、`aria-label` 选择器或 `table tbody tr` 结构。
- E 组直接依赖：`data-loan-no`（348、351、355），`.pill`（306、338、356），`select[aria-label="状态筛选"]`（302、334–336、342、346、352），`input[aria-label="搜索借单"]`（311、317、353、369），`table tbody tr`（294、319、345），固定文本“共 36 条”（298）、按钮名“下一页”“归还”（320、349）。
- 影响：候选若为修复竞态/状态管理而重写组件，功能、可见文案、接口全部正确，但去掉内部 `data-loan-no`/`.pill` 或把 `aria-label` 改成其它可访问名称，E09 会把 loanNo 取成 `null` 并报 `ROW_NOT_FOUND`，E05 也取不到 pill。最小改动型候选风险较低，但按 TASK 字面这是未公开的实现耦合，应视为潜在的误杀源，而非核心契约本身。

### 中低

**V-06 C06 的“混合借还”实际是串行，且不检查归还是否成功。**
- TASK 4.3（`TASK.md:80`）要求并发借还混合后的恒等式。C06（177–192）每轮先 `jpost` 借出并 `await`，再查列表、再 `jpost` 归还并 `await`，没有并发混跑；归还响应完全不看（187），若归还一直失败但库存恒等式仍成立，`okMix` 仍可能为 true。
- 影响：仅借出或仅归还锁正确、混合并发时出现超卖/死锁的实现，可能通过 C06。

**V-07 D09 的中途插入测试对升序实现近似空转，不能区分偏移分页与键集游标。**
- TASK 4.4（`TASK.md:87–89`）。D09（233–240）通过公开 API 插入新单；API 生成的 createdAt 为当前时间（运行日期 2026-12-29），晚于 seed 最后一条（2026-10-03）。按 TASK 升序升序，新单必然追加在尾部，旧的第一个 nextCursor 继续取第二页不会重复；一个用 `OFFSET` 的假游标同样可以通过 D02 静态遍历和 D09。
- 影响：真正“在游标之前插入新单”的情况没有构造，仅靠本断言不能证明键集游标不挤掉旧行。建议增加带旧 createdAt 的原子 fixture 或在 seed 中设计同刻/早于游标的新单，并直接验证游标不可退化为偏移。

**V-08 A04 对 field 过严，同时 checkedOutOn 方向的字段归属没有断言。**
- TASK 4.1（`TASK.md:59–60`）只要求 `field` 指出 `checkedOutOn` 或 `dueOn`。A04（66）对同日却强制 `field === "dueOn"`；一个合法实现若把同日错误归于 `checkedOutOn`（或把两字段作为一对报在 checkedOutOn）会被误杀。
- 反向缺口：A06（72）等真正 checkedOutOn 非法的用例完全不检查 field；没有任何断言证明实现会把 checkedOutOn 的错误指向 checkedOutOn。前端字段旁提示同样无断言（见 V-02）。
- 影响：有争议的误杀风险；同时字段定位契约仅被弱覆盖。

### 低

**V-09 导出内容仅比条数，存在同数量不同内容混过。** D13（251–252）名为 `export equals full`，实际只比较 `expRows.length === rows.length - 1`；D16（258–260）也只比 status 筛选条数。候选导出行号/字段值错误、重复行、漏行但总数相同时，D13/D16 仍通过。建议对全量导出按 loanNo/字段做多重集比较，对筛选导出逐行验证 status/q 条件。

**V-10 E10 是近乎恒真的无效断言。** E10（359–362）注释声称验证“状态筛选可用 Tab 聚焦”，但只断言 `!!focused.tag`；按 Tab 后 `document.activeElement` 必然有 tagName，即便焦点在 body 或无关按钮也为真。该条不证明键盘可达，也不对应 TASK 任何要求，却占用 E 组 11 条中的 1 条。应删除，或改为断言焦点是 `select[aria-label="状态筛选"]`。

**V-11 回退路径与文档/流程计数不一致。** `verifier/README.md:13` 允许 `--no-browser`；`run.mjs:388` 跳过 E 组后 `summary.ok` 只基于已跑断言。如果 HTTP 全过，会输出 `ok=true`、exit 0、total=45，而不是 rubric 的 56；没有“正式模式必须跑满 56 条”的守卫。Chromium 缺失时只加 E00，total=46 而非 56（README:22 已说明是 1 条失败，但 rubric 仍笼统写 56）。浏览器中途崩溃额外加 E99，可能产生 56 之外的条数。另 `README.md:17` 声称 A 组有“25 个非法输入”，实际 A04–A08 仅 5 个非法请求。作为冒烟参数可接受，但正式验收不应使用 `--no-browser`，并应以正常模式且 56 条全过为准。

**V-12 部分期望值取自候选自己的 seed。** `run.mjs:23` 用 `loadSeed(appDir)` 读候选 `data/seed.json`，`harness.mjs` 的 `loadSeed` 同样读 appDir；D04/D05/D06/D16 的期望数量随之变化。TASK 声称 seed 固定，但若候选误改/篡改 seed，这些期望会跟着变（E02 的硬编码 36 和其它硬编码实体又会部分抵消）。黑盒验收建议用 verifier 侧只读 seed 副本或哈希校验作为 oracle。此项不影响正常候选，但降低防规避强度。

## 5. 结论

- **断言规模与计数**：正常路径确为 56 个核心断言，A/B/C/D/E = 11/10/6/18/11；核心 ID 无重复。
- **主路径覆盖**：四组原始缺陷的典型主路径均有针对性断言（日期字面量/非法日历/1–28 天与 422、顺序重放与不同 key 并发、8 抢 1 与 6 抢 3、全量导出与 RFC 4180 引号、状态/搜索/翻页/竞态/时区）。静态看，初始基线在这些断言下会大面积失败（这是设计意图，非本次实跑结果）。
- **覆盖缺口**：不是 TASK 4 的逐条全覆盖。中severity 缺口包括导出 q 与换行、q 的会员名/大小写/status 叠加、非法 status 与 limit 边界、浏览器新建借单/字段错误/可借数刷新/搜索竞态、同 key 并发与重启后重放、D03 允许降序与同刻排序未测；另有 E 组未声明 DOM 耦合的误杀风险。它们主要影响“56/56 是否等价于完整满足 TASK”，并不会让原始四类主缺陷轻易通过。
- **误杀判断**：未发现足以单独推翻整套 verifier 的必然误杀；A04 的 `field === dueOn` 是明确的过严点，E 组对 `data-loan-no`/`.pill`/`aria-label` 的依赖是实际但取决于候选前端重构幅度的误杀风险。
- **静态复核意见**：**有条件通过（仅静态）**——作为主路径回归验收器可用，但报告不得据此宣称已完整覆盖 TASK 或替代实跑签核；建议优先处理 V-01 至 V-05，其次 V-06 至 V-08。
- **动态实跑未做**：未运行 npm、node、Playwright 或服务，无法确认 reference/alt 是否 56/56、无法确认 controls 是否按预期失败、无法评估竞态时序稳定性/Chromium 可用性/退出码。正式发布前必须在允许环境实际运行 verifier 并留存报告；本报告不构成该签核。
