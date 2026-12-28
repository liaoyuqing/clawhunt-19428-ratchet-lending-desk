# control-01 只改前端日期

改对 src/dates.ts，但服务端 server/date.mjs 仍是旧的时间戳逻辑：非法日期仍能入库，跨时区仍偏一天。
预期：A-date 组判败（A04/A05/A07 等），其余组通过。
