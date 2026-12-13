import React, { useState } from 'react';
import {
  Terminal,
  GitBranch,
  Download,
  Copy,
  Check,
  Clock,
  Globe,
  Code2,
  FileDown,
} from 'lucide-react';
import {
  AppointmentData,
  Doctor,
  Patient,
  RecordVersionCommit,
} from '../models/ClinicalDomain';

interface DevOpsLabPanelProps {
  patients: Patient[];
  doctors: Doctor[];
  appointments: AppointmentData[];
  gitHistory: RecordVersionCommit[];
}

const SHELL_SCRIPT_PREVIEW = `#!/usr/bin/env bash
# EX9: Automate daily appointment summaries from exported JSON/CSV clinical records
set -euo pipefail

INPUT_FILE="\${1:-data/appointments.json}"
TARGET_DATE="\${2:-$(date +%Y-%m-%d)}"
LOG_DIR="logs"
OUTPUT_FILE="\${LOG_DIR}/appointment-summary-\${TARGET_DATE}.txt"

mkdir -p "\${LOG_DIR}"

if [[ ! -f "\${INPUT_FILE}" ]]; then
  echo "Error: Appointment input file '\${INPUT_FILE}' not found." >&2
  exit 1
fi

echo "============================================================" > "\${OUTPUT_FILE}"
echo " CARELEDGER CLINICAL APPOINTMENT SUMMARY (\${TARGET_DATE})" >> "\${OUTPUT_FILE}"
echo " Generated: $(date -u '+%Y-%m-%d %H:%M:%S UTC')" >> "\${OUTPUT_FILE}"
echo "============================================================" >> "\${OUTPUT_FILE}"

node -e '
const fs = require("fs");
const records = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const targetDate = process.argv[2];
const matching = records.filter(r => !targetDate || r.scheduledDate === targetDate || targetDate === "ALL");
console.log("Total Appointments:", matching.length);
const byDept = {};
for (const r of matching) {
  byDept[r.department] = (byDept[r.department] || 0) + 1;
}
console.log("By Department:", JSON.stringify(byDept));
console.log("--- Schedule ---");
for (const r of matching) {
  console.log(\`[\${r.scheduledDate} \${r.scheduledTime}] \${r.patientId} (\${r.patientName}) -> \${r.doctorName} | \${r.status} | \${r.reason}\`);
}
' "\${INPUT_FILE}" "\${TARGET_DATE}" >> "\${OUTPUT_FILE}"

cat "\${OUTPUT_FILE}"`;

const CRON_CONFIG_PREVIEW = `# EX10: Cron Schedule for Automated Clinical Appointment Summaries & Health Check Reminders
SHELL=/bin/bash
PATH=/usr/local/bin:/usr/bin:/bin
CLINICAL_HOME=/app/applet

# 1. Daily 07:00 AM - Generate morning appointment summary report
0 7 * * * cd "$CLINICAL_HOME" && ./scripts/appointment-summary.sh data/appointments.json "$(date +\\%Y-\\%m-\\%d)" >> logs/cron-summary.log 2>&1

# 2. Daily 18:00 PM - Dispatch next-day patient health checkup reminders
0 18 * * * cd "$CLINICAL_HOME" && ./scripts/health-reminders.sh data/appointments.json >> logs/cron-reminders.log 2>&1

# 3. Weekly Monday 08:00 AM - Audit Follow-Up Due patients for critical lab reviews
0 8 * * 1 cd "$CLINICAL_HOME" && ./scripts/appointment-summary.sh data/appointments.json ALL >> logs/weekly-audit.log 2>&1`;

const GH_PAGES_WORKFLOW_PREVIEW = `name: Deploy Patient Health Portal to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4`;

export const DevOpsLabPanel: React.FC<DevOpsLabPanelProps> = ({
  patients,
  doctors,
  appointments,
  gitHistory,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'typescript' | 'automation' | 'git'>(
    'typescript'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simulatedShellOutput, setSimulatedShellOutput] = useState<string | null>(null);
  const [ghUsername, setGhUsername] = useState('your-github-username');
  const [ghRepo, setGhRepo] = useState('patient-health-record-system');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runSummarySimulation = () => {
    const today = new Date().toISOString().slice(0, 10);
    const byDept = appointments.reduce<Record<string, number>>((acc, item) => {
      acc[item.department] = (acc[item.department] ?? 0) + 1;
      return acc;
    }, {});

    const lines = [
      '============================================================',
      ` CARELEDGER CLINICAL APPOINTMENT SUMMARY (${today})`,
      '============================================================',
      `Total Scheduled & Follow-Up Appointments: ${appointments.length}`,
      `Department Breakdown: ${JSON.stringify(byDept)}`,
      '--- Clinical Roster ---',
      ...appointments.map(
        (a) =>
          `[${a.scheduledDate} ${a.scheduledTime}] ${a.patientId} (${a.patientName}) -> ${a.doctorName} | ${a.status} | ${a.reason}`
      ),
    ];
    setSimulatedShellOutput(lines.join('\n'));
  };

  const selectedPatient = patients[0];
  const sampleDoctor = doctors[0];

  return (
    <section className="space-y-6" aria-labelledby="devops-heading">
      <div className="patient-record-card p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              Experiments EX8 – EX12 · TypeScript OOP, Shell & Cron Automation, Git & GitHub Pages
            </p>
            <h2 id="devops-heading" className="text-2xl font-bold text-slate-900">
              Engineering, Automation & Record Versioning Hub
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="./CareLedger_Project_Report.pdf"
              download="CareLedger_Project_Report.pdf"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              Download Project PDF
            </a>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveSubTab('typescript')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'typescript'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              TypeScript Classes
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('automation')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'automation'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Shell & Cron
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('git')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeSubTab === 'git'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Git, PR & Pages
            </button>
          </div>
          </div>
        </div>
      </div>

      {activeSubTab === 'typescript' && (
        <div className="clinical-dashboard-grid">
          <div className="grid-col-6 patient-record-card p-6">
            <div className="flex items-center gap-2 mb-3">
              <Code2 className="w-5 h-5 text-teal-700" />
              <h3 className="text-lg font-bold text-slate-900">
                Live TypeScript Class Instances
              </h3>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Defined in <code className="text-slate-800">src/models/ClinicalDomain.ts</code> and
              actively powering state across the portal.
            </p>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="font-mono font-semibold text-teal-800">
                  Patient.prototype.getClinicalSummary()
                </p>
                <p className="font-mono text-slate-700 mt-1">
                  {selectedPatient
                    ? selectedPatient.getClinicalSummary()
                    : 'No patient instances available'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="font-mono font-semibold text-teal-800">
                  Doctor.prototype.getCredentialLabel()
                </p>
                <p className="font-mono text-slate-700 mt-1">
                  {sampleDoctor?.getCredentialLabel()}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="font-mono font-semibold text-teal-800">
                  Prescription.prototype.getSummary()
                </p>
                <p className="font-mono text-slate-700 mt-1">
                  {selectedPatient?.prescriptions[0]?.getSummary() ??
                    'Issue a prescription to inspect live output'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid-col-6 patient-record-card p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Domain Architecture Overview
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              Strongly typed encapsulation with validation rules, getters, and JSON serialization.
            </p>
            <pre className="text-xs font-mono bg-slate-900 text-slate-100 p-4 rounded-xl whitespace-pre-wrap break-words leading-relaxed">
{`export class Patient {
  public readonly patientId: string;
  public bloodGroup: BloodGroup;
  private _prescriptions: Prescription[];
  private _testResults: LabTestResultData[];

  public addPrescription(rx: Prescription): void
  public addTestResult(result: LabTestResultData): void
  public getClinicalSummary(): string
}

export class Doctor {
  public issuePrescription(
    patientId: string,
    medicationName: string,
    dosage: string,
    frequency: string,
    durationDays: number,
    instructions: string
  ): Prescription
}`}
            </pre>
          </div>
        </div>
      )}

      {activeSubTab === 'automation' && (
        <div className="clinical-dashboard-grid">
          <div className="grid-col-7 patient-record-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-teal-700" />
                <h3 className="text-lg font-bold text-slate-900">
                  scripts/appointment-summary.sh
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={runSummarySimulation}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  Run Summary Preview
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      'appointments.json',
                      JSON.stringify(appointments, null, 2),
                      'application/json'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy('shell', SHELL_SCRIPT_PREVIEW)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  {copiedId === 'shell' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
            </div>

            <pre className="text-xs font-mono bg-slate-900 text-slate-100 p-4 rounded-xl whitespace-pre-wrap break-words leading-relaxed">
              {SHELL_SCRIPT_PREVIEW}
            </pre>

            {simulatedShellOutput && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Generated Appointment Summary Output:
                </p>
                <pre className="text-xs font-mono bg-emerald-950 text-emerald-100 p-4 rounded-xl whitespace-pre-wrap break-words">
                  {simulatedShellOutput}
                </pre>
              </div>
            )}
          </div>

          <div className="grid-col-5 patient-record-card p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-700" />
                <h3 className="text-lg font-bold text-slate-900">
                  scripts/health-reminders.cron
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('cron', CRON_CONFIG_PREVIEW)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {copiedId === 'cron' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy
              </button>
            </div>
            <pre className="text-xs font-mono bg-slate-900 text-slate-100 p-4 rounded-xl whitespace-pre-wrap break-words leading-relaxed">
              {CRON_CONFIG_PREVIEW}
            </pre>
            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Install on Linux/macOS servers with{' '}
              <code className="font-mono text-slate-800">crontab scripts/health-reminders.cron</code>.
              Includes daily 07:00 summary generation, 18:00 checkup reminder dispatch, and Monday
              08:00 follow-up audits.
            </p>
          </div>
        </div>
      )}

      {activeSubTab === 'git' && (
        <div className="clinical-dashboard-grid">
          {/* Live Record Versioning Log */}
          <div className="grid-col-7 patient-record-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <GitBranch className="w-5 h-5 text-teal-700" />
              <h3 className="text-lg font-bold text-slate-900">
                Git Record Versioning & Branch History
              </h3>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Every registration, prescription, and lab mutation logs a traceable version snapshot,
              mirroring the repository&apos;s feature-branch and PR review workflow.
            </p>
            <div className="divide-y divide-slate-100">
              {gitHistory.map((commit) => (
                <div key={commit.commitHash} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{commit.message}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Branch: <span className="font-mono text-teal-700">{commit.branch}</span> ·{' '}
                      {commit.author} · {commit.patientId}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{commit.snapshotSummary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-xs text-slate-700 tabular-nums">
                      {commit.commitHash}
                    </span>
                    <p className="text-xs text-slate-400 tabular-nums mt-0.5">{commit.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* GitHub Pages Deployment & PR Workflow */}
          <div className="grid-col-5 patient-record-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-teal-700" />
              <h3 className="text-lg font-bold text-slate-900">
                GitHub Pages Deployment Workflow
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="gh-user" className="block text-xs font-medium text-slate-700 mb-1">
                  GitHub Username
                </label>
                <input
                  id="gh-user"
                  type="text"
                  value={ghUsername}
                  onChange={(e) => setGhUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="gh-repo" className="block text-xs font-medium text-slate-700 mb-1">
                  Repository Name
                </label>
                <input
                  id="gh-repo"
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-100">
              <p className="text-xs font-medium text-teal-900">Configured GitHub Pages URL Pattern</p>
              <p className="text-xs font-mono text-teal-800 break-all mt-1">
                https://{ghUsername || 'username'}.github.io/{ghRepo || 'repo'}/
              </p>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                .github/workflows/deploy.yml
              </span>
              <button
                type="button"
                onClick={() => handleCopy('ghpages', GH_PAGES_WORKFLOW_PREVIEW)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {copiedId === 'ghpages' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy YAML
              </button>
            </div>

            <pre className="text-xs font-mono bg-slate-900 text-slate-100 p-3.5 rounded-xl overflow-x-auto max-h-64 leading-relaxed">
              {GH_PAGES_WORKFLOW_PREVIEW}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
};
