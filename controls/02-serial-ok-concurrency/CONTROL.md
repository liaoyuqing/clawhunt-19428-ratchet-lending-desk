# control-02 串行正常但并发丢失更新

单请求一切正常，无事务、读后写，await 让出后并发会超卖。预期：C-concurrency 组判败（C02/C03/C04/C05）。
