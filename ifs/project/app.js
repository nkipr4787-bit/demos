(function () {
  "use strict";

  const SG_RATE = 0.12;
  const STATUS_OPTIONS = ["New", "Checking records", "Waiting on employer", "Resolved"];
  const caseList = document.getElementById("case-list");
  const caseCount = document.getElementById("case-count");
  const caseView = document.getElementById("case-view");
  let records = [];
  let selectedId = "";

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function calculate(record) {
    const expected = roundMoney(Number(record.ordinary_time_earnings) * SG_RATE);
    const difference = roundMoney(expected - Number(record.contribution_received));
    const shortfall = Math.max(0, difference);
    return { expected: expected, shortfall: shortfall, flagged: shortfall > 0 };
  }

  function money(value) {
    return new Intl.NumberFormat("en-AU", {
      style: "currency",
      currency: "AUD",
      minimumFractionDigits: 2
    }).format(value);
  }

  function selectedRecord() {
    return records.find(function (record) { return record.id === selectedId; });
  }

  function renderQueue() {
    caseList.innerHTML = "";
    records.forEach(function (record) {
      const result = calculate(record);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "case-row";
      button.setAttribute("aria-current", record.id === selectedId ? "true" : "false");
      button.setAttribute("aria-label", record.id + ", " + record.member_ref + ", " + record.status);
      button.innerHTML =
        '<span class="case-top"><span class="case-id">' + escapeText(record.id) + '</span>' +
        '<span class="case-state">' + escapeText(record.status) + '</span></span>' +
        '<span class="case-member">' + escapeText(record.member_ref) + '</span>' +
        '<span class="case-meta"><span>' + escapeText(record.employer_ref) + '</span>' +
        '<span>' + escapeText(record.quarter) + '</span></span>' +
        '<span class="case-gap">' +
        (result.flagged ? "Apparent gap " + money(result.shortfall) : "No gap in sample records") +
        '</span>';
      button.addEventListener("click", function () {
        selectedId = record.id;
        render();
      });
      caseList.appendChild(button);
    });
    caseCount.textContent = records.length + " sample cases";
  }

  function auditMarkup(items) {
    return items.slice().reverse().map(function (entry) {
      return '<li><time>' + escapeText(entry.at) + '</time><span>' +
        escapeText(entry.event) + '</span></li>';
    }).join("");
  }

  function renderDetails() {
    const record = selectedRecord();
    if (!record) {
      caseView.innerHTML = '<p class="error">No sample case is available.</p>';
      return;
    }

    const result = calculate(record);
    const finding = result.flagged ? "Possible shortfall" : "No shortfall identified";
    caseView.innerHTML =
      '<header class="detail-header">' +
        '<div><h2>' + escapeText(record.id) + '</h2>' +
        '<p>' + escapeText(record.member_ref) + ' · ' + escapeText(record.employer_ref) +
        ' · ' + escapeText(record.quarter) + '</p></div>' +
        '<p class="detail-status">' + escapeText(record.status) + '</p>' +
      '</header>' +
      '<div class="summary">' +
        '<div class="summary-item"><p>12% reference amount</p><strong>' + money(result.expected) + '</strong>' +
        '<p class="summary-explainer">OTE multiplied by the sample rate</p></div>' +
        '<div class="summary-item"><p>Contribution recorded</p><strong>' + money(record.contribution_received) + '</strong>' +
        '<p class="summary-explainer">In the sample contribution record</p></div>' +
        '<div class="summary-item"><p>' + escapeText(finding) + '</p><strong>' + money(result.shortfall) + '</strong>' +
        '<p class="summary-explainer">Check original records before taking action</p></div>' +
      '</div>' +
      '<section class="data-section" aria-labelledby="check-title">' +
        '<h3 id="check-title">Contribution check</h3>' +
        '<table class="record-table"><thead><tr><th>Sample record</th><th>Quarter</th><th>OTE</th><th>12% reference</th><th>Recorded</th></tr></thead>' +
        '<tbody><tr>' +
          '<td data-label="Sample record">' + escapeText(record.member_ref) + '</td>' +
          '<td data-label="Quarter">' + escapeText(record.quarter) + '</td>' +
          '<td data-label="OTE">' + money(record.ordinary_time_earnings) + '</td>' +
          '<td data-label="12% reference">' + money(result.expected) + '</td>' +
          '<td data-label="Recorded">' + money(record.contribution_received) + '</td>' +
        '</tr></tbody></table>' +
        '<p class="table-note">Sample payslip and contribution records only. A difference may have another explanation.</p>' +
      '</section>' +
      '<form class="actions" id="status-form">' +
        '<div><label for="status-select">Case status</label><select id="status-select" name="status"></select></div>' +
        '<button type="submit">Save status</button>' +
        '<p class="notice" id="status-notice" role="status" aria-live="polite"></p>' +
      '</form>' +
      '<section class="audit-section" aria-labelledby="audit-title">' +
        '<h3 id="audit-title">Audit history · sample events</h3>' +
        '<ul class="audit-list">' + auditMarkup(record.audit) + '</ul>' +
        '<p class="local-note">Changes stay in this browser session. Refreshing restores the sample data.</p>' +
      '</section>';

    const select = document.getElementById("status-select");
    STATUS_OPTIONS.forEach(function (status) {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = status === record.status;
      select.appendChild(option);
    });

    document.getElementById("status-form").addEventListener("submit", function (event) {
      event.preventDefault();
      const nextStatus = select.value;
      const notice = document.getElementById("status-notice");
      if (nextStatus === record.status) {
        notice.textContent = "Choose a different status before saving.";
        return;
      }
      record.status = nextStatus;
      record.audit.push({
        at: new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
        event: "Status changed to " + nextStatus + " in this sample session"
      });
      render();
      document.getElementById("status-notice").textContent = "Status saved and added to the sample audit history.";
    });
  }

  function render() {
    renderQueue();
    renderDetails();
  }

  fetch("./repo/sample_cases.json")
    .then(function (response) {
      if (!response.ok) throw new Error("Could not load the sample records.");
      return response.json();
    })
    .then(function (data) {
      records = data.cases.map(function (record) {
        return Object.assign({}, record, { audit: record.audit.slice() });
      });
      selectedId = records.length ? records[0].id : "";
      render();
    })
    .catch(function () {
      caseList.textContent = "Sample records could not be loaded.";
      caseView.innerHTML = '<p class="error">The prototype could not load its local sample data.</p>';
    });
}());
