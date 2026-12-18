// A single in-memory printer owns both the print effect and its receipt.
// Replies can be lost independently of the durable-for-this-run receipt.
export type Fault = "reply" | "request" | "none";
export type Settings = Readonly<{copies: number; duplex: boolean}>;
export type Job = Readonly<{id: number; pages: number; owner: string; expires: number}>;
export type Receipt = Readonly<{job: number; copies: number; sheets: number; saved: number}>;
export type Reply =
  | {kind: "denied" | "timeout" | "expired"}
  | {kind: "printed" | "replayed"; receipt: Receipt};

export function paper(pages: number, settings: Settings) {
  const {copies, duplex} = settings;
  if (!Number.isInteger(pages) || pages < 1 || pages > 10000 ||
      !Number.isInteger(copies) || copies < 1 || copies > 5 || typeof duplex !== "boolean") {
    throw new RangeError("Check page count, copies and sides.");
  }
  // A new copy always starts on its own sheet, including for odd page counts.
  const sheets = (duplex ? Math.ceil(pages / 2) : pages) * copies;
  return {sheets, saved: pages * copies - sheets};
}

export class Queue {
  readonly #jobs = new Map<number, Job>();
  readonly #receipts = new Map<number, Receipt>();

  constructor(jobs: readonly Job[]) {
    for (const job of jobs) {
      if (this.#jobs.has(job.id) || !Number.isSafeInteger(job.id) || job.id < 1 ||
          !job.owner || !Number.isFinite(job.expires)) throw new Error("Invalid print job");
      paper(job.pages, {copies: 1, duplex: false});
      this.#jobs.set(job.id, Object.freeze({...job}));
    }
  }

  // Observe the printer separately from the reply that reaches the user.
  tray(id: number, owner: string) {
    return this.#jobs.get(id)?.owner === owner ? this.#receipts.get(id) : undefined;
  }

  release(id: number, owner: string, options: Settings, now: number, fault: Fault = "none"): Reply {
    const job = this.#jobs.get(id);
    if (!job || job.owner !== owner || !Number.isFinite(now)) return {kind: "denied"};
    if (fault === "request") return {kind: "timeout"};
    const existing = this.#receipts.get(id);
    // Expiry can remove an unclaimed job, but cannot undo a completed release.
    if (existing) return fault === "reply" ? {kind:"timeout"} : {kind:"replayed", receipt:existing};
    if (now >= job.expires) return {kind:"expired"};

    const receipt = Object.freeze({job:id, copies:options.copies, ...paper(job.pages, options)});
    this.#receipts.set(id, receipt);
    return fault === "reply" ? {kind:"timeout"} : {kind:"printed", receipt};
  }
}
