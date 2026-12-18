// Approval handling for the Saab working project.
// Each request keeps a version number. An approval must carry the version it was read with.

export function createRequest(id = "REQ-2041") {
  return { id, status: "pending", version: 1, approvedBy: null, log: [] };
}

export function read(request) {
  return { id: request.id, status: request.status, version: request.version };
}

export function approve(request, reviewer, version, guarded = true) {
  const entry = { reviewer, sentVersion: version };
  if (request.status === "approved" && guarded) {
    request.log.push({ ...entry, result: "rejected", detail: `Already approved by ${request.approvedBy}` });
    return { result: "rejected" };
  }
  if (guarded && version !== request.version) {
    request.log.push({ ...entry, result: "rejected", detail: "The request changed after it was read" });
    return { result: "rejected" };
  }
  const previous = request.approvedBy;
  request.status = "approved";
  request.approvedBy = reviewer;
  request.version += 1;
  request.log.push({
    ...entry,
    result: "accepted",
    detail: previous && previous !== reviewer ? `Overwrote approval by ${previous}` : `Approved, now version ${request.version}`,
  });
  return { result: "accepted" };
}

// Two reviewers open the same request, then both approve using the version they saw.
export function simultaneous(guarded = true, order = ["Reviewer A", "Reviewer B"]) {
  const request = createRequest();
  const seen = Object.fromEntries(order.map(r => [r, read(request).version]));
  const outcomes = order.map(r => ({ reviewer: r, ...approve(request, r, seen[r], guarded) }));
  return { request, outcomes };
}

export function acceptedCount(request) {
  return request.log.filter(e => e.result === "accepted").length;
}
