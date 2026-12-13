#!/usr/bin/env bash
# EX9: Automate daily appointment summaries from clinical JSON records
set -euo pipefail

INPUT_FILE="${1:-data/appointments.json}"
TARGET_DATE="${2:-ALL}"
LOG_DIR="logs"
STAMP="$(date +%Y-%m-%d)"
OUTPUT_FILE="${LOG_DIR}/appointment-summary-${STAMP}.txt"

mkdir -p "${LOG_DIR}"

if [[ ! -f "${INPUT_FILE}" ]]; then
  echo "Error: Appointment input file '${INPUT_FILE}' not found." >&2
  exit 1
fi

{
  echo "============================================================"
  echo " CARELEDGER CLINICAL APPOINTMENT SUMMARY (${TARGET_DATE})"
  echo " Generated: $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
  echo "============================================================"

  node -e '
    const fs = require("fs");
    const records = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    const targetDate = process.argv[2];
    const matching = records.filter(
      (r) => targetDate === "ALL" || r.scheduledDate === targetDate
    );
    console.log("Total Appointments:", matching.length);
    const byDept = {};
    for (const r of matching) {
      byDept[r.department] = (byDept[r.department] || 0) + 1;
    }
    console.log("By Department:", JSON.stringify(byDept));
    console.log("--- Schedule ---");
    for (const r of matching) {
      console.log(
        `[${r.scheduledDate} ${r.scheduledTime}] ${r.patientId} (${r.patientName}) -> ${r.doctorName} | ${r.status} | ${r.reason}`
      );
    }
  ' "${INPUT_FILE}" "${TARGET_DATE}"
} > "${OUTPUT_FILE}"

cat "${OUTPUT_FILE}"
