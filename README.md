# CareLedger Clinical Portal — Patient Health Record System

Comprehensive web engineering implementation covering Experiments **EX1 through EX12**:

- **EX1 & EX2 (Bootstrap Grid Registration)**: Responsive patient intake form built with Bootstrap 5 grid classes (`container-fluid`, `row`, `col-12`, `col-md-6`, `col-lg-4`, `g-3`) in `src/components/PatientRegistrationForm.tsx`.
- **EX3 & EX4 (CSS Cards, Gradients & CSS Grid Dashboard)**: Custom medical-themed gradients, rounded `.patient-record-card` elevation shadows, and `.clinical-dashboard-grid` 12-column CSS Grid in `src/index.css`.
- **EX5 (Clinical Validation)**: Strict validation for `PAT-XXXX` IDs, ABO/Rh blood groups, contact phone/email, emergency contacts, and medical history in `src/models/ClinicalDomain.ts`.
- **EX6 (Dynamic DOM Updates)**: Real-time prescription & lab result updates paired with an imperative DOM audit stream in `src/components/PatientRecordWorkspace.tsx`.
- **EX7 (Async Pharma API)**: `async/await` OpenFDA Drug Label API integration with NIH RxNav fallback and `AbortController` in `src/services/pharmaApi.ts`.
- **EX8 (TypeScript OOP Classes)**: Strongly typed `Patient`, `Doctor`, and `Prescription` classes in `src/models/ClinicalDomain.ts`.
- **EX9 & EX10 (Shell & Cron Automation)**: `scripts/appointment-summary.sh`, `scripts/health-reminders.sh`, and `scripts/health-reminders.cron`.
- **EX11 & EX12 (Git Versioning, PR Review & GitHub Pages)**: Feature-branch Git workflow, `.github/PULL_REQUEST_TEMPLATE.md`, and `.github/workflows/deploy.yml` configured with `base: './'` in `vite.config.ts`.

## Local Development

```bash
npm install
npm run dev
```

## Automation Scripts

```bash
chmod +x scripts/appointment-summary.sh scripts/health-reminders.sh
./scripts/appointment-summary.sh data/appointments.json ALL
./scripts/health-reminders.sh data/appointments.json
```

Install scheduled reminders with:

```bash
crontab scripts/health-reminders.cron
```

## GitHub Pages Deployment

1. Push this repository (including `main` and feature branches) to GitHub.
2. Under **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` builds `dist/` and deploys to `https://<your-username>.github.io/<your-repo>/`.
