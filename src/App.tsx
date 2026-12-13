import React, { useEffect, useState } from 'react';
import {
  Activity,
  CalendarClock,
  ChevronRight,
  FileText,
  FlaskConical,
  Pill,
  Plus,
  Users,
} from 'lucide-react';
import {
  AppointmentData,
  LabTestResultData,
  LabTestStatus,
  Patient,
  PatientRecordJSON,
  Prescription,
  PrescriptionStatus,
  RecordVersionCommit,
} from './models/ClinicalDomain';
import {
  CLINICAL_HERO_BANNER,
  SEED_APPOINTMENTS,
  SEED_DOCTORS,
  SEED_GIT_HISTORY,
  instantiateSeedPatients,
} from './data/seedClinicalData';
import { PatientRegistrationForm } from './components/PatientRegistrationForm';
import { PatientRecordWorkspace } from './components/PatientRecordWorkspace';
import { PharmaLookupPanel } from './components/PharmaLookupPanel';
import { DevOpsLabPanel } from './components/DevOpsLabPanel';

type PortalSection = 'dashboard' | 'registration' | 'records' | 'pharma' | 'devops';

const STORAGE_KEY_PATIENTS = 'careledger_patients_v1';
const STORAGE_KEY_APPOINTMENTS = 'careledger_appointments_v1';
const STORAGE_KEY_GIT = 'careledger_git_history_v1';

function createCommitHash(): string {
  return Math.random().toString(16).slice(2, 9);
}

function loadInitialPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PATIENTS);
    if (raw) {
      const parsed: PatientRecordJSON[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item) => new Patient(item));
      }
    }
  } catch {
    // Fallback to seed records
  }
  return instantiateSeedPatients();
}

function loadInitialAppointments(): AppointmentData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPOINTMENTS);
    if (raw) {
      const parsed: AppointmentData[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed appointments
  }
  return SEED_APPOINTMENTS;
}

function loadInitialGitHistory(): RecordVersionCommit[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GIT);
    if (raw) {
      const parsed: RecordVersionCommit[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed commits
  }
  return SEED_GIT_HISTORY;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<PortalSection>('dashboard');
  const [patients, setPatients] = useState<Patient[]>(loadInitialPatients);
  const [appointments, setAppointments] = useState<AppointmentData[]>(loadInitialAppointments);
  const [gitHistory, setGitHistory] = useState<RecordVersionCommit[]>(loadInitialGitHistory);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    () => patients[0]?.patientId ?? 'PAT-1042'
  );
  const [prefilledDrug, setPrefilledDrug] = useState<{
    brandName: string;
    genericName: string;
  } | null>(null);

  // Quick appointment scheduling state on Dashboard
  const [aptPatientId, setAptPatientId] = useState<string>(
    () => patients[0]?.patientId ?? 'PAT-1042'
  );
  const [aptDate, setAptDate] = useState<string>('2026-12-15');
  const [aptTime, setAptTime] = useState<string>('10:30');
  const [aptReason, setAptReason] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_PATIENTS,
        JSON.stringify(patients.map((p) => p.toJSON()))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [patients]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPOINTMENTS, JSON.stringify(appointments));
    } catch {
      // Ignore storage quota errors
    }
  }, [appointments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GIT, JSON.stringify(gitHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [gitHistory]);

  const recordGitCommit = (
    branch: string,
    author: string,
    patientId: string,
    message: string,
    snapshotSummary: string
  ) => {
    const newCommit: RecordVersionCommit = {
      commitHash: createCommitHash(),
      branch,
      author,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
      message,
      patientId,
      snapshotSummary,
    };
    setGitHistory((prev) => [newCommit, ...prev]);
  };

  const handleRegisterPatient = (newPatient: Patient) => {
    setPatients((prev) => [newPatient, ...prev]);
    setSelectedPatientId(newPatient.patientId);
    setAptPatientId(newPatient.patientId);
    recordGitCommit(
      'feature/patient-intake',
      'Clinical Intake Desk',
      newPatient.patientId,
      `Register patient ${newPatient.patientId} (${newPatient.fullName})`,
      `Blood Group ${newPatient.bloodGroup} · Validated intake & baseline vitals`
    );
  };

  const handleAddPrescription = (patientId: string, rx: Prescription) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.patientId !== patientId) return p;
        const cloned = new Patient(p.toJSON());
        cloned.addPrescription(rx);
        return cloned;
      })
    );
    const doc = SEED_DOCTORS.find((d) => d.doctorId === rx.doctorId);
    recordGitCommit(
      'feature/pharma-rx-sync',
      doc?.name ?? 'Attending MD',
      patientId,
      `Issue ${rx.prescriptionId}: ${rx.medicationName} (${rx.dosage})`,
      rx.getSummary()
    );
  };

  const handleUpdatePrescriptionStatus = (
    patientId: string,
    prescriptionId: string,
    status: PrescriptionStatus
  ) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.patientId !== patientId) return p;
        const cloned = new Patient(p.toJSON());
        cloned.updatePrescriptionStatus(prescriptionId, status);
        return cloned;
      })
    );
    recordGitCommit(
      'main',
      'Clinical Pharmacy Review',
      patientId,
      `Update ${prescriptionId} status to ${status}`,
      `Prescription state transitioned to ${status}`
    );
  };

  const handleAddLabTest = (patientId: string, test: LabTestResultData) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.patientId !== patientId) return p;
        const cloned = new Patient(p.toJSON());
        cloned.addTestResult(test);
        return cloned;
      })
    );
    recordGitCommit(
      'main',
      'Clinical Diagnostics Lab',
      patientId,
      `Log ${test.testId}: ${test.testName} (${test.status})`,
      `${test.value} ${test.unit} (Ref: ${test.referenceRange})`
    );
  };

  const handleUpdateLabStatus = (
    patientId: string,
    testId: string,
    status: LabTestStatus
  ) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.patientId !== patientId) return p;
        const cloned = new Patient(p.toJSON());
        cloned.updateTestResultStatus(testId, status);
        return cloned;
      })
    );
    recordGitCommit(
      'main',
      'Attending Physician Review',
      patientId,
      `Flag ${testId} as ${status}`,
      `Diagnostic panel status updated to ${status}`
    );
  };

  const handleScheduleAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.patientId === aptPatientId);
    if (!patient || !aptReason.trim()) return;
    const doc =
      SEED_DOCTORS.find((d) => d.doctorId === patient.primaryDoctorId) ?? SEED_DOCTORS[0];

    const newApt: AppointmentData = {
      appointmentId: `APT-${Math.floor(704 + Math.random() * 290)}`,
      patientId: patient.patientId,
      patientName: patient.fullName,
      doctorId: doc.doctorId,
      doctorName: doc.name,
      department: doc.department,
      scheduledDate: aptDate,
      scheduledTime: aptTime,
      reason: aptReason.trim(),
      status: 'Scheduled',
    };
    setAppointments((prev) => [newApt, ...prev]);
    setAptReason('');
  };

  const totalActiveRx = patients.reduce((sum, p) => sum + p.activePrescriptionCount, 0);
  const criticalLabsCount = patients.reduce(
    (sum, p) => sum + p.testResults.filter((t) => t.status === 'Critical').length,
    0
  );
  const selectedPatient =
    patients.find((p) => p.patientId === selectedPatientId) ?? patients[0];

  const navItems: Array<{ id: PortalSection; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'registration', label: 'Registration' },
    { id: 'records', label: 'Records' },
    { id: 'pharma', label: 'Pharma API' },
    { id: 'devops', label: 'DevOps & Git' },
  ];

  return (
    <div className="min-h-screen clinical-gradient-canvas flex flex-col">
      {/* Top Bar Contract: Zone 1 Brand Wordmark — Zone 2 5 Single-Line Nav Links — Zone 3 1 Primary CTA */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('dashboard');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            CareLedger
          </a>

          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`text-sm font-medium py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-teal-800 border-teal-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('registration')}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Register Patient
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`text-xs font-semibold py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === item.id ? 'text-teal-700 underline underline-offset-4' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 space-y-8">
        {activeSection === 'dashboard' && (
          <>
            {/* Clinical Suite Hero Split */}
            <section className="patient-record-card overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 clinical-banner-gradient text-white p-8 md:p-10 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs font-medium text-teal-100 mb-2">
                      Clinical Operations & Health Record Portal
                    </p>
                    <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
                      Unified Patient Health Records & Clinical Care Ledger
                    </h1>
                    <p className="text-sm md:text-base text-teal-50/90 mt-3 max-w-xl leading-relaxed">
                      Register validated patient intakes, manage dynamic prescriptions and lab
                      panels, verify FDA drug monographs, and automate appointment summaries.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveSection('records')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-teal-950 bg-white hover:bg-teal-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Open Clinical Records
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSection('pharma')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Lookup Pharma API
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 relative min-h-[220px] bg-slate-100">
                  <img
                    src={CLINICAL_HERO_BANNER}
                    alt="Modern daylight clinical consultation atrium"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover lg:h-full"
                  />
                </div>
              </div>
            </section>

            {/* 4-Column Clinical Metrics Strip */}
            <section
              aria-label="Clinical Portal Summary"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
            >
              <div className="patient-record-card p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Registered Patients</span>
                  <Users className="w-4 h-4 text-teal-700" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                  {patients.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Validated PAT-XXXX records</p>
              </div>

              <div className="patient-record-card p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Active Prescriptions</span>
                  <Pill className="w-4 h-4 text-teal-700" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                  {totalActiveRx}
                </p>
                <p className="text-xs text-slate-500 mt-1">Issued via Doctor class</p>
              </div>

              <div className="patient-record-card p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Critical Lab Flags</span>
                  <FlaskConical className="w-4 h-4 text-red-600" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                  {criticalLabsCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {criticalLabsCount > 0 ? 'Requires physician review' : 'All panels nominal'}
                </p>
              </div>

              <div className="patient-record-card p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Scheduled Appointments</span>
                  <CalendarClock className="w-4 h-4 text-teal-700" />
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                  {appointments.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">Cron summary ready</p>
              </div>
            </section>

            {/* EX4: CSS Grid Health Record Dashboard */}
            <section className="clinical-dashboard-grid" aria-label="Health Record CSS Grid Dashboard">
              {/* Left 8 Columns: Active Patient Record Cards */}
              <div className="grid-col-8 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">
                    Patient Health Record Cards
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveSection('records')}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-4 cursor-pointer"
                  >
                    Manage All Records
                  </button>
                </div>

                <div className="patient-cards-css-grid">
                  {patients.map((patient) => {
                    const doc = SEED_DOCTORS.find(
                      (d) => d.doctorId === patient.primaryDoctorId
                    );
                    return (
                      <article key={patient.patientId} className="patient-record-card p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-mono text-teal-700 tabular-nums">
                              {patient.patientId} · Blood {patient.bloodGroup}
                            </p>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {patient.age}y {patient.gender}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 mt-1">
                            {patient.fullName}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc?.name ?? 'Attending Physician'} · {patient.contactPhone}
                          </p>
                          <p className="text-xs text-slate-600 mt-3 leading-relaxed line-clamp-2">
                            {patient.medicalHistory}
                          </p>

                          <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs tabular-nums">
                            <div>
                              <span className="text-slate-400 block">BP</span>
                              <span className="font-mono font-semibold text-slate-800">
                                {patient.vitals.bloodPressure}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">HR</span>
                              <span className="font-mono font-semibold text-slate-800">
                                {patient.vitals.heartRateBpm} bpm
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block">SpO2</span>
                              <span className="font-mono font-semibold text-slate-800">
                                {patient.vitals.spo2Percent}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs text-slate-500 tabular-nums">
                            {patient.activePrescriptionCount} Rx · {patient.testResults.length} Labs
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPatientId(patient.patientId);
                              setActiveSection('records');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                          >
                            Open Chart
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Right 4 Columns: Attending Physicians & Appointment Queue */}
              <div className="grid-col-4 space-y-5">
                <div className="patient-record-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="w-4 h-4 text-teal-700" />
                    <h2 className="text-base font-bold text-slate-900">
                      Attending Physicians
                    </h2>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {SEED_DOCTORS.map((doc) => (
                      <div key={doc.doctorId} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                        <img
                          src={doc.avatarUrl}
                          alt={doc.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {doc.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {doc.specialization} · {doc.consultationRoom}
                          </p>
                          <p className="text-xs font-mono text-slate-400 tabular-nums">
                            {doc.availableDays.join(' / ')} · {doc.licenseNumber}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="patient-record-card p-5">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-700" />
                      <h2 className="text-base font-bold text-slate-900">
                        Upcoming Appointments
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSection('devops')}
                      className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                    >
                      Cron Script
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 mb-4">
                    {appointments.slice(0, 4).map((apt) => (
                      <div key={apt.appointmentId} className="py-2.5 first:pt-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-900">
                            {apt.patientName} ({apt.patientId})
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {apt.scheduledDate} {apt.scheduledTime}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{apt.reason}</p>
                        <p
                          className={`text-xs font-medium mt-0.5 ${
                            apt.status === 'Follow-Up Due'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {apt.status} · {apt.department}
                        </p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleScheduleAppointment} className="pt-3 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700">Schedule Follow-Up</p>
                    <select
                      aria-label="Select patient for appointment"
                      value={aptPatientId}
                      onChange={(e) => setAptPatientId(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white text-slate-900"
                    >
                      {patients.map((p) => (
                        <option key={p.patientId} value={p.patientId}>
                          {p.patientId} — {p.fullName}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        aria-label="Appointment date"
                        value={aptDate}
                        onChange={(e) => setAptDate(e.target.value)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                      <input
                        type="time"
                        aria-label="Appointment time"
                        value={aptTime}
                        onChange={(e) => setAptTime(e.target.value)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Consultation reason..."
                      value={aptReason}
                      onChange={(e) => setAptReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Appointment
                    </button>
                  </form>
                </div>
              </div>
            </section>
          </>
        )}

        {activeSection === 'registration' && (
          <PatientRegistrationForm
            doctors={SEED_DOCTORS}
            existingPatientIds={patients.map((p) => p.patientId)}
            onRegisterPatient={handleRegisterPatient}
            onCancel={() => setActiveSection('dashboard')}
          />
        )}

        {activeSection === 'records' && (
          <PatientRecordWorkspace
            patients={patients}
            doctors={SEED_DOCTORS}
            selectedPatientId={selectedPatientId}
            onSelectPatient={setSelectedPatientId}
            onAddPrescription={handleAddPrescription}
            onUpdatePrescriptionStatus={handleUpdatePrescriptionStatus}
            onAddLabTest={handleAddLabTest}
            onUpdateLabStatus={handleUpdateLabStatus}
            prefilledDrug={prefilledDrug}
            onClearPrefilledDrug={() => setPrefilledDrug(null)}
            onOpenPharmaLookup={() => setActiveSection('pharma')}
          />
        )}

        {activeSection === 'pharma' && (
          <PharmaLookupPanel
            activePatientLabel={
              selectedPatient
                ? `${selectedPatient.fullName} (${selectedPatient.patientId})`
                : 'Active Patient'
            }
            onPrescribeDrug={(drug) => {
              setPrefilledDrug(drug);
              setActiveSection('records');
            }}
          />
        )}

        {activeSection === 'devops' && (
          <DevOpsLabPanel
            patients={patients}
            doctors={SEED_DOCTORS}
            appointments={appointments}
            gitHistory={gitHistory}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/70">
        <div className="max-w-[1280px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>CareLedger Clinical Portal · Patient Health Record System</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('registration')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Intake Form
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('pharma')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Pharma Reference
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('devops')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Automation & Git
            </button>
            <a
              href="./CareLedger_Project_Report.pdf"
              download="CareLedger_Project_Report.pdf"
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              Project PDF
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
