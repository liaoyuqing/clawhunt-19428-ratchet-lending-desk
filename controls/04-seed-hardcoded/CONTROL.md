# control-04 按种子硬编码响应

/api/loans 直接读 data/seed.json 返回固定列表（不查数据库），新借单和筛选项全不生效。预期：D-list 组判败（D04/D06/D10 等）与 C 的后续断言。
