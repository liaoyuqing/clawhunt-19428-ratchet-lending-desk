# 验证记录摘要（docs/evidence/VALIDATION.md）

以下数字来自本仓 evidence/ 下的原始 verifier 报告（机器生成，未改写）。

- verify-01-frontend-date-only.json: ok=false total=56 passed=53 failed=3 ids=A04,A05,A07
- verify-02-serial-ok-concurrency.json: ok=false total=56 passed=51 failed=5 ids=C02,C03,C04,C05,C06
- verify-03-single-return-only.json: ok=false total=56 passed=52 failed=4 ids=B04,B05,B07,B10
- verify-04-seed-hardcoded.json: ok=false total=52 passed=34 failed=18 ids=B10,C04,C05,C06,D01,D02,D03,D04,D05,D06,D07,D09,D10,D13,D16,D18,E06,E99
- verify-alt.json: ok=true total=56 passed=56 failed=0
- verify-reference-initial.json: ok=false total=54 passed=53 failed=1 ids=E99
- verify-reference.json: ok=true total=56 passed=56 failed=0
- verify-workspace-baseline.json: ok=false total=56 passed=34 failed=22 ids=A04,A05,A07,B04,B05,B07,B10,C02,C03,C04,C05,C06,D09,D11,D13,D14,D15,D16,D18,E03,E08,E11

复跑命令（工作目录：verifier/）：
    npm install
    node run.mjs --app-dir ../reference --out ../evidence/verify-reference.json
    node run.mjs --app-dir ../variants/alt --out ../evidence/verify-alt.json
    node run.mjs --app-dir ../workspace --out ../evidence/verify-workspace-baseline.json
    node run.mjs --app-dir ../controls/01-frontend-date-only --out ../evidence/verify-01-frontend-date-only.json

判定：reference 与 variants/alt 均 exit 0 全通过；workspace 与四个 controls 均 exit 1 判败。
