export class Checker {
  constructor() { this.results = []; }
  add(id, group, ok, detail) {
    this.results.push({ id, group, ok: !!ok, detail: detail === undefined ? "" : String(detail).slice(0, 400) });
    return !!ok;
  }
  summary() {
    const total = this.results.length;
    const failed = this.results.filter((r) => !r.ok);
    return { total, passed: total - failed.length, failed: failed.length, ok: failed.length === 0 };
  }
}
