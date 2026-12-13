import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, UserPlus, RotateCcw } from 'lucide-react';
import {
  BLOOD_GROUPS,
  BloodGroup,
  Doctor,
  Patient,
  PatientInput,
  PatientValidationErrors,
  validatePatientRegistration,
} from '../models/ClinicalDomain';

interface PatientRegistrationFormProps {
  doctors: Doctor[];
  existingPatientIds: string[];
  onRegisterPatient: (patient: Patient) => void;
  onCancel?: () => void;
}

const INITIAL_FORM_STATE = (defaultDoctorId: string): PatientInput => ({
  patientId: '',
  fullName: '',
  age: 35,
  gender: 'Female',
  bloodGroup: 'O+',
  contactPhone: '',
  contactEmail: '',
  emergencyContact: '',
  medicalHistory: '',
  allergies: '',
  primaryDoctorId: defaultDoctorId,
  vitals: {
    bloodPressure: '120/80',
    heartRateBpm: 72,
    temperatureC: 36.7,
    spo2Percent: 98,
  },
});

export const PatientRegistrationForm: React.FC<PatientRegistrationFormProps> = ({
  doctors,
  existingPatientIds,
  onRegisterPatient,
  onCancel,
}) => {
  const defaultDoctorId = doctors[0]?.doctorId ?? 'DOC-201';
  const [formData, setFormData] = useState<PatientInput>(() =>
    INITIAL_FORM_STATE(defaultDoctorId)
  );
  const [errors, setErrors] = useState<PatientValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const suggestNextPatientId = () => {
    let maxNum = 1044;
    for (const id of existingPatientIds) {
      const match = id.match(/^PAT-(\d+)$/);
      if (match) {
        maxNum = Math.max(maxNum, Number.parseInt(match[1], 10));
      }
    }
    const nextId = `PAT-${maxNum + 1}`;
    updateField('patientId', nextId);
  };

  const updateField = <K extends keyof PatientInput>(field: K, value: PatientInput[K]) => {
    const next = { ...formData, [field]: value };
    setFormData(next);
    setSubmittedNotice(null);
    if (touched[field]) {
      setErrors(validatePatientRegistration(next, existingPatientIds));
    }
  };

  const updateVital = (
    key: NonNullable<PatientInput['vitals']> extends infer V ? keyof V : never,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      vitals: {
        bloodPressure: prev.vitals?.bloodPressure ?? '120/80',
        heartRateBpm: prev.vitals?.heartRateBpm ?? 72,
        temperatureC: prev.vitals?.temperatureC ?? 36.7,
        spo2Percent: prev.vitals?.spo2Percent ?? 98,
        [key]: value,
      },
    }));
  };

  const handleBlur = (field: keyof PatientInput) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validatePatientRegistration(formData, existingPatientIds));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validatePatientRegistration(formData, existingPatientIds);
    setErrors(validationErrors);
    setTouched({
      patientId: true,
      fullName: true,
      age: true,
      bloodGroup: true,
      contactPhone: true,
      contactEmail: true,
      emergencyContact: true,
      medicalHistory: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const newPatient = new Patient({
      ...formData,
      patientId: formData.patientId.trim().toUpperCase(),
      registeredAt: new Date().toISOString().slice(0, 10),
      prescriptions: [],
      testResults: [],
    });

    onRegisterPatient(newPatient);
    setSubmittedNotice(
      `Registered ${newPatient.fullName} (${newPatient.patientId}) in Blood Group ${newPatient.bloodGroup}.`
    );
    setFormData(INITIAL_FORM_STATE(defaultDoctorId));
    setTouched({});
    setErrors({});
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM_STATE(defaultDoctorId));
    setErrors({});
    setTouched({});
    setSubmittedNotice(null);
  };

  const fieldInputClass = (hasError?: string) =>
    `w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white transition-colors focus:outline-none focus-visible:ring-2 ${
      hasError
        ? 'border-red-500 focus-visible:ring-red-200'
        : 'border-slate-200 hover:border-slate-300 focus:border-teal-600 focus-visible:ring-teal-100'
    }`;

  return (
    <section
      aria-labelledby="registration-heading"
      className="patient-record-card p-6 md:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Responsive Bootstrap 5 Grid · Strict Clinical Validation
          </p>
          <h2 id="registration-heading" className="text-2xl font-bold text-slate-900">
            Patient Registration Intake
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Register a new patient record with validated identifier format, ABO/Rh blood group,
            verified contact channels, and documented medical history.
          </p>
        </div>

        <button
          type="button"
          onClick={suggestNextPatientId}
          className="px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Auto-Assign Next ID
        </button>
      </div>

      {submittedNotice && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{submittedNotice}</span>
        </div>
      )}

      {/* EX1 & EX2: Responsive Bootstrap 5 Grid */}
      <form onSubmit={handleSubmit} noValidate className="container-fluid px-0">
        <div className="row g-3">
          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="reg-patient-id" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Patient ID (PAT-XXXX) <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-patient-id"
              type="text"
              placeholder="PAT-1045"
              value={formData.patientId}
              onChange={(e) => updateField('patientId', e.target.value.toUpperCase())}
              onBlur={() => handleBlur('patientId')}
              aria-invalid={Boolean(errors.patientId)}
              className={`${fieldInputClass(errors.patientId)} font-mono tabular-nums`}
            />
            {errors.patientId && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.patientId}</span>
              </p>
            )}
          </div>

          <div className="col-12 col-md-6 col-lg-5">
            <label htmlFor="reg-full-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Legal Name <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-full-name"
              type="text"
              placeholder="e.g., Maya Lin"
              value={formData.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              onBlur={() => handleBlur('fullName')}
              aria-invalid={Boolean(errors.fullName)}
              className={fieldInputClass(errors.fullName)}
            />
            {errors.fullName && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.fullName}</span>
              </p>
            )}
          </div>

          <div className="col-6 col-md-4 col-lg-3">
            <label htmlFor="reg-blood-group" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Blood Group <span className="text-red-600">*</span>
            </label>
            <select
              id="reg-blood-group"
              value={formData.bloodGroup}
              onChange={(e) => updateField('bloodGroup', e.target.value as BloodGroup)}
              onBlur={() => handleBlur('bloodGroup')}
              className={fieldInputClass(errors.bloodGroup)}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
            {errors.bloodGroup && (
              <p className="mt-1.5 text-xs text-red-700">{errors.bloodGroup}</p>
            )}
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <label htmlFor="reg-age" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Age (Years) <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-age"
              type="number"
              min={0}
              max={120}
              value={formData.age}
              onChange={(e) => updateField('age', Number(e.target.value))}
              onBlur={() => handleBlur('age')}
              className={`${fieldInputClass(errors.age)} tabular-nums`}
            />
            {errors.age && <p className="mt-1.5 text-xs text-red-700">{errors.age}</p>}
          </div>

          <div className="col-12 col-md-4 col-lg-3">
            <label htmlFor="reg-gender" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gender
            </label>
            <select
              id="reg-gender"
              value={formData.gender}
              onChange={(e) =>
                updateField('gender', e.target.value as PatientInput['gender'])
              }
              className={fieldInputClass()}
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Non-Binary">Non-Binary</option>
            </select>
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="reg-doctor" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Attending Physician
            </label>
            <select
              id="reg-doctor"
              value={formData.primaryDoctorId}
              onChange={(e) => updateField('primaryDoctorId', e.target.value)}
              className={fieldInputClass()}
            >
              {doctors.map((doc) => (
                <option key={doc.doctorId} value={doc.doctorId}>
                  {doc.name} ({doc.department})
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6 col-lg-3">
            <label htmlFor="reg-allergies" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Known Allergies
            </label>
            <input
              id="reg-allergies"
              type="text"
              placeholder="e.g., Penicillin or None"
              value={formData.allergies}
              onChange={(e) => updateField('allergies', e.target.value)}
              className={fieldInputClass()}
            />
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Contact Phone <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              placeholder="+1-415-555-0192"
              value={formData.contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              onBlur={() => handleBlur('contactPhone')}
              aria-invalid={Boolean(errors.contactPhone)}
              className={`${fieldInputClass(errors.contactPhone)} tabular-nums`}
            />
            {errors.contactPhone && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.contactPhone}</span>
              </p>
            )}
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Contact Email <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="patient@example.org"
              value={formData.contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              onBlur={() => handleBlur('contactEmail')}
              aria-invalid={Boolean(errors.contactEmail)}
              className={fieldInputClass(errors.contactEmail)}
            />
            {errors.contactEmail && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.contactEmail}</span>
              </p>
            )}
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            <label htmlFor="reg-emergency" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Emergency Contact Phone <span className="text-red-600">*</span>
            </label>
            <input
              id="reg-emergency"
              type="tel"
              placeholder="+1-415-555-0144"
              value={formData.emergencyContact}
              onChange={(e) => updateField('emergencyContact', e.target.value)}
              onBlur={() => handleBlur('emergencyContact')}
              aria-invalid={Boolean(errors.emergencyContact)}
              className={`${fieldInputClass(errors.emergencyContact)} tabular-nums`}
            />
            {errors.emergencyContact && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.emergencyContact}</span>
              </p>
            )}
          </div>

          {/* Baseline Vitals row in Bootstrap grid */}
          <div className="col-6 col-md-3">
            <label htmlFor="reg-bp" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Blood Pressure (mmHg)
            </label>
            <input
              id="reg-bp"
              type="text"
              value={formData.vitals?.bloodPressure ?? '120/80'}
              onChange={(e) => updateVital('bloodPressure', e.target.value)}
              className={`${fieldInputClass()} font-mono tabular-nums`}
            />
          </div>

          <div className="col-6 col-md-3">
            <label htmlFor="reg-hr" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Heart Rate (bpm)
            </label>
            <input
              id="reg-hr"
              type="number"
              min={30}
              max={220}
              value={formData.vitals?.heartRateBpm ?? 72}
              onChange={(e) => updateVital('heartRateBpm', Number(e.target.value))}
              className={`${fieldInputClass()} font-mono tabular-nums`}
            />
          </div>

          <div className="col-6 col-md-3">
            <label htmlFor="reg-temp" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Temperature (°C)
            </label>
            <input
              id="reg-temp"
              type="number"
              step="0.1"
              min={34}
              max={42}
              value={formData.vitals?.temperatureC ?? 36.7}
              onChange={(e) => updateVital('temperatureC', Number(e.target.value))}
              className={`${fieldInputClass()} font-mono tabular-nums`}
            />
          </div>

          <div className="col-6 col-md-3">
            <label htmlFor="reg-spo2" className="block text-xs font-semibold text-slate-700 mb-1.5">
              SpO2 (%)
            </label>
            <input
              id="reg-spo2"
              type="number"
              min={60}
              max={100}
              value={formData.vitals?.spo2Percent ?? 98}
              onChange={(e) => updateVital('spo2Percent', Number(e.target.value))}
              className={`${fieldInputClass()} font-mono tabular-nums`}
            />
          </div>

          <div className="col-12">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="reg-history" className="block text-xs font-semibold text-slate-700">
                Medical History & Clinical Notes <span className="text-red-600">*</span>
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {formData.medicalHistory.length}/600 chars
              </span>
            </div>
            <textarea
              id="reg-history"
              rows={3}
              placeholder="Document chronic conditions, prior surgeries, ongoing therapies, or state 'No chronic medical history reported'."
              value={formData.medicalHistory}
              onChange={(e) => updateField('medicalHistory', e.target.value)}
              onBlur={() => handleBlur('medicalHistory')}
              aria-invalid={Boolean(errors.medicalHistory)}
              className={fieldInputClass(errors.medicalHistory)}
            />
            {errors.medicalHistory && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.medicalHistory}</span>
              </p>
            )}
          </div>

          <div className="col-12 pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 mt-2">
            <p className="text-xs text-slate-500">
              All submissions instantiate a TypeScript <code className="text-slate-700">Patient</code> record
              and append a version commit.
            </p>
            <div className="flex items-center gap-3">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Register Patient
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
};
