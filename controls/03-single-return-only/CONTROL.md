# control-03 只做单次归还，重试重复加库存

第一次归还 200 正常，但无 Idempotency-Key 回执也无状态守卫：重试再次 +1。预期：B-return 组判败（B03/B04/B05/B07）。
