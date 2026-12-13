import React, { useEffect, useRef, useState } from 'react';
import { Plus, Search, FlaskConical, Pill, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import {
  Doctor,
  LabTestResultData,
  LabTestStatus,
  Patient,
  Prescription,
  PrescriptionStatus,
} from '../models/ClinicalDomain';

interface PatientRecordWorkspaceProps {
  patients: Patient[];
  doctors: Doctor[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onAddPrescription: (patientId: string, rx: Prescription) => void;
  onUpdatePrescriptionStatus: (
    patientId: string,
    prescriptionId: string,
    status: PrescriptionStatus
  ) => void;
  onAddLabTest: (patientId: string, test: LabTestResultData) => void;
  onUpdateLabStatus: (patientId: string, testId: string, status: LabTestStatus) => void;
  prefilledDrug?: { brandName: string; genericName: string } | null;
  onClearPrefilledDrug: () => void;
  onOpenPharmaLookup: () => void;
}

export const PatientRecordWorkspace: React.FC<PatientRecordWorkspaceProps> = ({
  patients,
  doctors,
  selectedPatientId,
  onSelectPatient,
  onAddPrescription,
  onUpdatePrescriptionStatus,
  onAddLabTest,
  onUpdateLabStatus,
  prefilledDrug,
  onClearPrefilledDrug,
  onOpenPharmaLookup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [medName, setMedName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [dosage, setDosage] = useState('10 mg');
  const [frequency, setFrequency] = useState('Once daily');
  const [durationDays, setDurationDays] = useState(30);
  const [instructions, setInstructions] = useState('Take with water after meal.');
  const [rxDoctorId, setRxDoctorId] = useState(doctors[0]?.doctorId ?? 'DOC-201');
  const [rxError, setRxError] = useState<string | null>(null);

  const [testName, setTestName] = useState('');
  const [testValue, setTestValue] = useState('');
  const [testUnit, setTestUnit] = useState('mg/dL');
  const [testRefRange, setTestRefRange] = useState('70 - 99 mg/dL');
  const [testStatus, setTestStatus] = useState<LabTestStatus>('Normal');
  const [labError, setLabError] = useState<string | null>(null);

  // EX6: Direct DOM node reference for live imperative DOM audit stream
  const domMutationLogRef = useRef<HTMLUListElement | null>(null);

  const appendDomEvent = (summary: string) => {
    const listEl = domMutationLogRef.current;
    if (!listEl) return;
    const li = document.createElement('li');
    li.className =
      'flex items-baseline justify-between gap-4 py-2 border-b border-slate-100 text-xs text-slate-700';
    const textSpan = document.createElement('span');
    textSpan.textContent = summary;
    const timeSpan = document.createElement('span');
    timeSpan.className = 'font-mono text-slate-400 tabular-nums shrink-0';
    timeSpan.textContent = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    li.appendChild(textSpan);
    li.appendChild(timeSpan);
    listEl.prepend(li);
    while (listEl.children.length > 6) {
      listEl.removeChild(listEl.lastElementChild!);
    }
  };

  useEffect(() => {
    if (prefilledDrug) {
      setMedName(prefilledDrug.brandName);
      setGenericName(prefilledDrug.genericName);
      onClearPrefilledDrug();
    }
  }, [prefilledDrug, onClearPrefilledDrug]);

  const activePatient =
    patients.find((p) => p.patientId === selectedPatientId) ?? patients[0];

  const filteredPatients = patients.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.patientId.toLowerCase().includes(q) ||
      p.bloodGroup.toLowerCase().includes(q)
    );
  });

  const handleIssuePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient) return;
    if (!medName.trim() || !dosage.trim() || durationDays < 1) {
      setRxError('Enter medication name, dosage, and a valid duration (at least 1 day).');
      return;
    }
    setRxError(null);
    const prescriber =
      doctors.find((d) => d.doctorId === rxDoctorId) ?? doctors[0];
    const rx = prescriber.issuePrescription(
      activePatient.patientId,
      medName,
      dosage,
      frequency,
      durationDays,
      instructions,
      genericName || undefined
    );
    onAddPrescription(activePatient.patientId, rx);
    appendDomEvent(
      `DOM added Rx ${rx.prescriptionId}: ${rx.medicationName} (${rx.dosage}) for ${activePatient.patientId}`
    );
    setMedName('');
    setGenericName('');
  };

  const handleAddLabResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient) return;
    if (!testName.trim() || !testValue.trim()) {
      setLabError('Enter both test panel name and measured value.');
      return;
    }
    setLabError(null);
    const newTest: LabTestResultData = {
      testId: `LAB-${Math.floor(100 + Math.random() * 900)}`,
      testName: testName.trim(),
      value: testValue.trim(),
      unit: testUnit.trim() || 'units',
      referenceRange: testRefRange.trim() || 'Standard',
      status: testStatus,
      recordedAt: new Date().toISOString().slice(0, 10),
      orderedByDoctorId: activePatient.primaryDoctorId,
    };
    onAddLabTest(activePatient.patientId, newTest);
    appendDomEvent(
      `DOM added Lab ${newTest.testId}: ${newTest.testName} = ${newTest.value} ${newTest.unit} (${newTest.status})`
    );
    setTestName('');
    setTestValue('');
  };

  const renderStatusText = (status: LabTestStatus | PrescriptionStatus) => {
    switch (status) {
      case 'Normal':
      case 'Active':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {status}
          </span>
        );
      case 'Borderline':
      case 'Pending':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            {status}
          </span>
        );
      case 'Critical':
      case 'Discontinued':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="w-3.5 h-3.5" />
            {status}
          </span>
        );
    }
  };

  if (!activePatient) {
    return (
      <div className="patient-record-card p-10 text-center">
        <p className="text-base font-semibold text-slate-900">No patient records registered yet</p>
        <p className="text-sm text-slate-600 mt-1">
          Register your first patient to manage prescriptions and laboratory test panels.
        </p>
      </div>
    );
  }

  const assignedDoctor = doctors.find(
    (d) => d.doctorId === activePatient.primaryDoctorId
  );

  return (
    <div className="space-y-6">
      {/* Patient Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Clinical Records, Prescriptions & Lab Panels
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Select a patient card below to dynamically update prescriptions and laboratory results.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, name, blood group..."
            aria-label="Search patient records"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-100"
          />
        </div>
      </div>

      {/* EX3 & EX4: Rounded Patient Record Cards in CSS Grid */}
      <div className="patient-cards-css-grid">
        {filteredPatients.map((patient) => {
          const isSelected = patient.patientId === activePatient.patientId;
          const doc = doctors.find((d) => d.doctorId === patient.primaryDoctorId);
          return (
            <button
              key={patient.patientId}
              type="button"
              onClick={() => onSelectPatient(patient.patientId)}
              className={`patient-record-card text-left p-5 cursor-pointer ${
                isSelected ? 'patient-record-card--selected' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-teal-700 tabular-nums">
                    {patient.patientId} · Blood {patient.bloodGroup}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {patient.fullName}
                  </h3>
                </div>
                {patient.hasCriticalLabResult && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Critical Lab
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500 mt-2">
                {patient.age} yrs · {patient.gender} · {doc?.name ?? 'Unassigned'}
              </p>

              <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                {patient.medicalHistory}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>{patient.activePrescriptionCount} active Rx</span>
                <span>{patient.testResults.length} lab panels</span>
                <span>BP {patient.vitals.bloodPressure}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Patient CSS Grid Detail Workspace */}
      <div className="clinical-dashboard-grid">
        {/* Selected Patient Summary Banner */}
        <div className="grid-col-12 patient-record-card clinical-subtle-gradient p-6">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-mono text-teal-700 tabular-nums">
                Active Chart · {activePatient.patientId} · Registered {activePatient.registeredAt}
              </p>
              <h3 className="text-xl font-bold text-slate-900">
                {activePatient.fullName} — {activePatient.age}y {activePatient.gender} · Blood Group{' '}
                {activePatient.bloodGroup}
              </h3>
              <p className="text-sm text-slate-600">
                <strong className="font-semibold text-slate-800">Medical History:</strong>{' '}
                {activePatient.medicalHistory}
              </p>
              <p className="text-xs text-slate-500">
                Allergies: {activePatient.allergies} · Phone: {activePatient.contactPhone} · Emergency:{' '}
                {activePatient.emergencyContact}
              </p>
            </div>

            {assignedDoctor && (
              <div className="flex items-center gap-3 shrink-0">
                <img
                  src={assignedDoctor.avatarUrl}
                  alt={assignedDoctor.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{assignedDoctor.name}</p>
                  <p className="text-xs text-slate-500">
                    {assignedDoctor.specialization} · {assignedDoctor.consultationRoom}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Left 6 cols: Dynamic Prescriptions */}
        <section className="grid-col-6 patient-record-card p-6" aria-labelledby="rx-section-heading">
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-teal-700" />
              <h3 id="rx-section-heading" className="text-lg font-bold text-slate-900">
                Prescriptions ({activePatient.prescriptions.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenPharmaLookup}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
            >
              Search Pharma API
            </button>
          </div>

          {/* Add Prescription Form */}
          <form onSubmit={handleIssuePrescription} className="space-y-3 pb-5 mb-5 border-b border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rx-med-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Medication Name
                </label>
                <input
                  id="rx-med-name"
                  type="text"
                  placeholder="e.g., Lisinopril"
                  value={medName}
                  onChange={(e) => setMedName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label htmlFor="rx-dosage" className="block text-xs font-medium text-slate-700 mb-1">
                  Dosage
                </label>
                <input
                  id="rx-dosage"
                  type="text"
                  placeholder="10 mg"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="rx-freq" className="block text-xs font-medium text-slate-700 mb-1">
                  Frequency
                </label>
                <input
                  id="rx-freq"
                  type="text"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label htmlFor="rx-days" className="block text-xs font-medium text-slate-700 mb-1">
                  Duration (Days)
                </label>
                <input
                  id="rx-days"
                  type="number"
                  min={1}
                  max={365}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label htmlFor="rx-doc" className="block text-xs font-medium text-slate-700 mb-1">
                  Prescribing MD
                </label>
                <select
                  id="rx-doc"
                  value={rxDoctorId}
                  onChange={(e) => setRxDoctorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-600"
                >
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rx-inst" className="block text-xs font-medium text-slate-700 mb-1">
                Administration Instructions
              </label>
              <input
                id="rx-inst"
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            {rxError && <p className="text-xs text-red-700">{rxError}</p>}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Issue Prescription
            </button>
          </form>

          {/* Prescription List */}
          {activePatient.prescriptions.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No prescriptions issued for {activePatient.fullName}. Use the form above or look up a medication via the Pharma API.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activePatient.prescriptions.map((rx) => (
                <div key={rx.prescriptionId} className="py-3.5 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm text-slate-900">
                        {rx.medicationName} · {rx.dosage}
                      </span>
                      {renderStatusText(rx.status)}
                    </div>
                    <p className="text-xs text-slate-600">
                      {rx.frequency} · {rx.durationDays} days · Issued {rx.issuedAt} ({rx.prescriptionId})
                    </p>
                    <p className="text-xs text-slate-500">{rx.instructions}</p>
                  </div>

                  <select
                    aria-label={`Change status for ${rx.medicationName}`}
                    value={rx.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as PrescriptionStatus;
                      onUpdatePrescriptionStatus(
                        activePatient.patientId,
                        rx.prescriptionId,
                        nextStatus
                      );
                      appendDomEvent(
                        `DOM updated Rx ${rx.prescriptionId} status -> ${nextStatus}`
                      );
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-teal-600"
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Discontinued">Discontinued</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right 6 cols: Dynamic Lab Test Results */}
        <section className="grid-col-6 patient-record-card p-6" aria-labelledby="lab-section-heading">
          <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-teal-700" />
              <h3 id="lab-section-heading" className="text-lg font-bold text-slate-900">
                Laboratory Test Results ({activePatient.testResults.length})
              </h3>
            </div>
          </div>

          <form onSubmit={handleAddLabResult} className="space-y-3 pb-5 mb-5 border-b border-slate-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="lab-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Test Panel Name
                </label>
                <input
                  id="lab-name"
                  type="text"
                  placeholder="e.g., Serum Creatinine"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="lab-val" className="block text-xs font-medium text-slate-700 mb-1">
                    Result Value
                  </label>
                  <input
                    id="lab-val"
                    type="text"
                    placeholder="1.05"
                    value={testValue}
                    onChange={(e) => setTestValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label htmlFor="lab-unit" className="block text-xs font-medium text-slate-700 mb-1">
                    Unit
                  </label>
                  <input
                    id="lab-unit"
                    type="text"
                    value={testUnit}
                    onChange={(e) => setTestUnit(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="lab-ref" className="block text-xs font-medium text-slate-700 mb-1">
                  Reference Range
                </label>
                <input
                  id="lab-ref"
                  type="text"
                  value={testRefRange}
                  onChange={(e) => setTestRefRange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label htmlFor="lab-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Clinical Flag
                </label>
                <select
                  id="lab-status"
                  value={testStatus}
                  onChange={(e) => setTestStatus(e.target.value as LabTestStatus)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-600"
                >
                  <option value="Normal">Normal</option>
                  <option value="Borderline">Borderline</option>
                  <option value="Critical">Critical</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            {labError && <p className="text-xs text-red-700">{labError}</p>}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Record Lab Result
            </button>
          </form>

          {activePatient.testResults.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No laboratory test panels logged yet for {activePatient.fullName}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">Panel</th>
                    <th className="py-2 px-3 text-right">Measured</th>
                    <th className="py-2 px-3">Flag</th>
                    <th className="py-2 pl-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activePatient.testResults.map((test) => (
                    <tr key={test.testId} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-900">{test.testName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Ref: {test.referenceRange} · {test.recordedAt}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {test.value} {test.unit}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderStatusText(test.status)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <select
                          aria-label={`Update flag for ${test.testName}`}
                          value={test.status}
                          onChange={(e) => {
                            const nextFlag = e.target.value as LabTestStatus;
                            onUpdateLabStatus(
                              activePatient.patientId,
                              test.testId,
                              nextFlag
                            );
                            appendDomEvent(
                              `DOM updated Lab ${test.testId} (${test.testName}) -> ${nextFlag}`
                            );
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                        >
                          <option value="Normal">Normal</option>
                          <option value="Borderline">Borderline</option>
                          <option value="Critical">Critical</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Direct DOM Event Ledger */}
        <div className="grid-col-12 patient-record-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Live DOM Clinical Update Stream
            </h3>
            <span className="text-xs text-slate-500">
              Imperative DOM node updates appended upon prescription or lab mutation
            </span>
          </div>
          <ul ref={domMutationLogRef} className="m-0 p-0 list-none">
            <li className="py-2 text-xs text-slate-500">
              Add or update a prescription or lab result above to observe real-time DOM mutations.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
