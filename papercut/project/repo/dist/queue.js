export function paper(pages, settings) {
    const { copies, duplex } = settings;
    if (!Number.isInteger(pages) || pages < 1 || pages > 10000 ||
        !Number.isInteger(copies) || copies < 1 || copies > 5 || typeof duplex !== "boolean") {
        throw new RangeError("Check page count, copies and sides.");
    }
    // A new copy always starts on its own sheet, including for odd page counts.
    const sheets = (duplex ? Math.ceil(pages / 2) : pages) * copies;
    return { sheets, saved: pages * copies - sheets };
}
export class Queue {
    #jobs = new Map();
    #receipts = new Map();
    constructor(jobs) {
        for (const job of jobs) {
            if (this.#jobs.has(job.id) || !Number.isSafeInteger(job.id) || job.id < 1 ||
                !job.owner || !Number.isFinite(job.expires))
                throw new Error("Invalid print job");
            paper(job.pages, { copies: 1, duplex: false });
            this.#jobs.set(job.id, Object.freeze({ ...job }));
        }
    }
    // Observe the printer separately from the reply that reaches the user.
    tray(id, owner) {
        return this.#jobs.get(id)?.owner === owner ? this.#receipts.get(id) : undefined;
    }
    release(id, owner, options, now, fault = "none") {
        const job = this.#jobs.get(id);
        if (!job || job.owner !== owner || !Number.isFinite(now))
            return { kind: "denied" };
        if (fault === "request")
            return { kind: "timeout" };
        const existing = this.#receipts.get(id);
        // Expiry can remove an unclaimed job, but cannot undo a completed release.
        if (existing)
            return fault === "reply" ? { kind: "timeout" } : { kind: "replayed", receipt: existing };
        if (now >= job.expires)
            return { kind: "expired" };
        const receipt = Object.freeze({ job: id, copies: options.copies, ...paper(job.pages, options) });
        this.#receipts.set(id, receipt);
        return fault === "reply" ? { kind: "timeout" } : { kind: "printed", receipt };
    }
}
