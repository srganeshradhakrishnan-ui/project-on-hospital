## Pull Request Summary
Describe the clinical feature, validation rule, or automation script updated in this branch.

## Experiments Covered
- [ ] EX1–EX2: Responsive patient registration with Bootstrap 5 grid
- [ ] EX3–EX4: Rounded patient-record cards, shadows, gradients & CSS Grid dashboard
- [ ] EX5: Form validation (Patient ID, blood group, contact, medical history)
- [ ] EX6: Dynamic DOM updates for prescriptions & lab results
- [ ] EX7: Async Pharma API lookup (OpenFDA / RxNav)
- [ ] EX8: TypeScript domain classes (`Patient`, `Doctor`, `Prescription`)
- [ ] EX9–EX10: Shell scripts & cron configuration
- [ ] EX11–EX12: Git record versioning & GitHub Pages workflow

## Verification Checklist
- [ ] `npm run lint` passes with zero TypeScript errors
- [ ] `npm run build` succeeds cleanly
- [ ] `bash scripts/appointment-summary.sh data/appointments.json ALL` verified
- [ ] Sensitive patient PII is never committed directly into repository logs
