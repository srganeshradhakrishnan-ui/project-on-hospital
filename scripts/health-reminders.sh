#!/usr/bin/env bash
# EX10: Generate health checkup & follow-up reminder queue for cron execution
set -euo pipefail

INPUT_FILE="${1:-data/appointments.json}"
LOG_DIR="logs"
REMINDER_LOG="${LOG_DIR}/health-reminders-$(date +%Y-%m-%d).log"

mkdir -p "${LOG_DIR}"

if [[ ! -f "${INPUT_FILE}" ]]; then
  echo "Error: Appointment input file '${INPUT_FILE}' not found." >&2
  exit 1
fi

{
  echo "[$(date -u '+%Y-%m-%d %H:%M:%S UTC')] Dispatching health check reminders"
  node -e '
    const fs = require("fs");
    const records = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    for (const r of records) {
      const priority = r.status === "Follow-Up Due" ? "PRIORITY_FOLLOW_UP" : "STANDARD_CHECKUP";
      console.log(
        `REMINDER [${priority}] -> Patient ${r.patientId} (${r.patientName}) | Visit: ${r.scheduledDate} ${r.scheduledTime} with ${r.doctorName} (${r.reason})`
      );
    }
  ' "${INPUT_FILE}"
} >> "${REMINDER_LOG}"

tail -n 10 "${REMINDER_LOG}"
