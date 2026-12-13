/**
 * Core TypeScript Clinical Domain Classes (EX8)
 * Implements Patient, Doctor, Prescription, LabTestResult, and validation logic.
 */

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type PrescriptionStatus = 'Active' | 'Completed' | 'Discontinued';
export type LabTestStatus = 'Normal' | 'Borderline' | 'Critical' | 'Pending';

export interface PatientValidationErrors {
  patientId?: string;
  fullName?: string;
  age?: string;
  gender?: string;
  bloodGroup?: string;
  contactPhone?: string;
  contactEmail?: string;
  emergencyContact?: string;
  medicalHistory?: string;
  allergies?: string;
}

export interface PatientInput {
  patientId: string;
  fullName: string;
  age: number;
  gender: 'Female' | 'Male' | 'Non-Binary';
  bloodGroup: BloodGroup;
  contactPhone: string;
  contactEmail: string;
  emergencyContact: string;
  medicalHistory: string;
  allergies: string;
  primaryDoctorId: string;
  vitals?: {
    bloodPressure: string;
    heartRateBpm: number;
    temperatureC: number;
    spo2Percent: number;
  };
}

export interface LabTestResultData {
  testId: string;
  testName: string;
  value: string;
  unit: string;
  referenceRange: string;
  status: LabTestStatus;
  recordedAt: string;
  orderedByDoctorId: string;
}

export interface PrescriptionData {
  prescriptionId: string;
  patientId: string;
  doctorId: string;
  medicationName: string;
  genericName?: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructions: string;
  issuedAt: string;
  status: PrescriptionStatus;
}

export interface DoctorData {
  doctorId: string;
  name: string;
  specialization: string;
  department: string;
  licenseNumber: string;
  avatarUrl: string;
  consultationRoom: string;
  availableDays: string[];
}

export interface AppointmentData {
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  scheduledDate: string;
  scheduledTime: string;
  reason: string;
  status: 'Scheduled' | 'Checked-In' | 'Completed' | 'Follow-Up Due';
}

export interface RecordVersionCommit {
  commitHash: string;
  branch: string;
  author: string;
  timestamp: string;
  message: string;
  patientId: string;
  snapshotSummary: string;
}

export class Prescription {
  public readonly prescriptionId: string;
  public readonly patientId: string;
  public readonly doctorId: string;
  public medicationName: string;
  public genericName?: string;
  public dosage: string;
  public frequency: string;
  public durationDays: number;
  public instructions: string;
  public readonly issuedAt: string;
  public status: PrescriptionStatus;

  constructor(data: PrescriptionData) {
    if (!data.medicationName.trim()) {
      throw new Error('Medication name is required for a Prescription.');
    }
    if (data.durationDays <= 0) {
      throw new Error('Prescription duration must be at least 1 day.');
    }
    this.prescriptionId = data.prescriptionId;
    this.patientId = data.patientId;
    this.doctorId = data.doctorId;
    this.medicationName = data.medicationName.trim();
    this.genericName = data.genericName?.trim();
    this.dosage = data.dosage.trim();
    this.frequency = data.frequency.trim();
    this.durationDays = data.durationDays;
    this.instructions = data.instructions.trim();
    this.issuedAt = data.issuedAt;
    this.status = data.status;
  }

  public isActive(): boolean {
    return this.status === 'Active';
  }

  public setStatus(nextStatus: PrescriptionStatus): void {
    this.status = nextStatus;
  }

  public getSummary(): string {
    return `${this.medicationName} (${this.dosage}) · ${this.frequency} for ${this.durationDays} days`;
  }

  public toJSON(): PrescriptionData {
    return {
      prescriptionId: this.prescriptionId,
      patientId: this.patientId,
      doctorId: this.doctorId,
      medicationName: this.medicationName,
      genericName: this.genericName,
      dosage: this.dosage,
      frequency: this.frequency,
      durationDays: this.durationDays,
      instructions: this.instructions,
      issuedAt: this.issuedAt,
      status: this.status,
    };
  }
}

export class Doctor {
  public readonly doctorId: string;
  public readonly name: string;
  public readonly specialization: string;
  public readonly department: string;
  public readonly licenseNumber: string;
  public readonly avatarUrl: string;
  public readonly consultationRoom: string;
  public readonly availableDays: string[];

  constructor(data: DoctorData) {
    this.doctorId = data.doctorId;
    this.name = data.name;
    this.specialization = data.specialization;
    this.department = data.department;
    this.licenseNumber = data.licenseNumber;
    this.avatarUrl = data.avatarUrl;
    this.consultationRoom = data.consultationRoom;
    this.availableDays = [...data.availableDays];
  }

  public issuePrescription(
    patientId: string,
    medicationName: string,
    dosage: string,
    frequency: string,
    durationDays: number,
    instructions: string,
    genericName?: string
  ): Prescription {
    const id = `RX-${Math.floor(10000 + Math.random() * 90000)}`;
    return new Prescription({
      prescriptionId: id,
      patientId,
      doctorId: this.doctorId,
      medicationName,
      genericName,
      dosage,
      frequency,
      durationDays,
      instructions,
      issuedAt: new Date().toISOString().slice(0, 10),
      status: 'Active',
    });
  }

  public getCredentialLabel(): string {
    return `${this.name} · ${this.specialization} (${this.licenseNumber})`;
  }

  public toJSON(): DoctorData {
    return {
      doctorId: this.doctorId,
      name: this.name,
      specialization: this.specialization,
      department: this.department,
      licenseNumber: this.licenseNumber,
      avatarUrl: this.avatarUrl,
      consultationRoom: this.consultationRoom,
      availableDays: [...this.availableDays],
    };
  }
}

export interface PatientRecordJSON extends PatientInput {
  registeredAt: string;
  prescriptions: PrescriptionData[];
  testResults: LabTestResultData[];
}

export class Patient {
  public readonly patientId: string;
  public fullName: string;
  public age: number;
  public gender: 'Female' | 'Male' | 'Non-Binary';
  public bloodGroup: BloodGroup;
  public contactPhone: string;
  public contactEmail: string;
  public emergencyContact: string;
  public medicalHistory: string;
  public allergies: string;
  public primaryDoctorId: string;
  public readonly registeredAt: string;
  public vitals: {
    bloodPressure: string;
    heartRateBpm: number;
    temperatureC: number;
    spo2Percent: number;
  };
  private _prescriptions: Prescription[];
  private _testResults: LabTestResultData[];

  constructor(data: PatientRecordJSON) {
    this.patientId = data.patientId.trim().toUpperCase();
    this.fullName = data.fullName.trim();
    this.age = data.age;
    this.gender = data.gender;
    this.bloodGroup = data.bloodGroup;
    this.contactPhone = data.contactPhone.trim();
    this.contactEmail = data.contactEmail.trim();
    this.emergencyContact = data.emergencyContact.trim();
    this.medicalHistory = data.medicalHistory.trim();
    this.allergies = data.allergies.trim() || 'None reported';
    this.primaryDoctorId = data.primaryDoctorId;
    this.registeredAt = data.registeredAt;
    this.vitals = data.vitals ?? {
      bloodPressure: '120/78',
      heartRateBpm: 72,
      temperatureC: 36.7,
      spo2Percent: 98,
    };
    this._prescriptions = (data.prescriptions ?? []).map((rx) => new Prescription(rx));
    this._testResults = [...(data.testResults ?? [])];
  }

  public get prescriptions(): Prescription[] {
    return [...this._prescriptions];
  }

  public get testResults(): LabTestResultData[] {
    return [...this._testResults];
  }

  public get activePrescriptionCount(): number {
    return this._prescriptions.filter((rx) => rx.isActive()).length;
  }

  public get hasCriticalLabResult(): boolean {
    return this._testResults.some((t) => t.status === 'Critical');
  }

  public addPrescription(rx: Prescription): void {
    this._prescriptions.unshift(rx);
  }

  public updatePrescriptionStatus(prescriptionId: string, status: PrescriptionStatus): void {
    const found = this._prescriptions.find((rx) => rx.prescriptionId === prescriptionId);
    if (found) {
      found.setStatus(status);
    }
  }

  public addTestResult(result: LabTestResultData): void {
    this._testResults.unshift(result);
  }

  public updateTestResultStatus(testId: string, status: LabTestStatus, value?: string): void {
    this._testResults = this._testResults.map((t) =>
      t.testId === testId
        ? {
            ...t,
            status,
            value: value !== undefined ? value : t.value,
          }
        : t
    );
  }

  public getClinicalSummary(): string {
    return `${this.fullName} (${this.patientId}) · Blood Group ${this.bloodGroup} · ${this.activePrescriptionCount} active Rx · ${this._testResults.length} lab panels`;
  }

  public toJSON(): PatientRecordJSON {
    return {
      patientId: this.patientId,
      fullName: this.fullName,
      age: this.age,
      gender: this.gender,
      bloodGroup: this.bloodGroup,
      contactPhone: this.contactPhone,
      contactEmail: this.contactEmail,
      emergencyContact: this.emergencyContact,
      medicalHistory: this.medicalHistory,
      allergies: this.allergies,
      primaryDoctorId: this.primaryDoctorId,
      registeredAt: this.registeredAt,
      vitals: { ...this.vitals },
      prescriptions: this._prescriptions.map((rx) => rx.toJSON()),
      testResults: [...this._testResults],
    };
  }
}

export function validatePatientRegistration(
  input: PatientInput,
  existingPatientIds: string[] = []
): PatientValidationErrors {
  const errors: PatientValidationErrors = {};
  const normalizedId = input.patientId.trim().toUpperCase();

  // EX5: Patient ID validation (e.g. PAT-1042)
  if (!/^PAT-\d{4,6}$/.test(normalizedId)) {
    errors.patientId = 'Patient ID must match PAT-XXXX (4 to 6 digits, e.g., PAT-1048).';
  } else if (existingPatientIds.includes(normalizedId)) {
    errors.patientId = `Patient ID ${normalizedId} is already registered in the ledger.`;
  }

  // Full name
  if (input.fullName.trim().length < 3 || !/^[a-zA-Z\s.'-]+$/.test(input.fullName.trim())) {
    errors.fullName = 'Enter a valid full name (at least 3 alphabetical characters).';
  }

  // Age
  if (!Number.isFinite(input.age) || input.age < 0 || input.age > 120) {
    errors.age = 'Age must be between 0 and 120 years.';
  }

  // EX5: Blood Group strict validation
  if (!BLOOD_GROUPS.includes(input.bloodGroup)) {
    errors.bloodGroup = 'Select a valid ABO/Rh blood group (A+, A-, B+, B-, AB+, AB-, O+, O-).';
  }

  // EX5: Contact phone & email validation
  const strippedPhone = input.contactPhone.replace(/[\s()-]/g, '');
  if (!/^\+?\d{10,15}$/.test(strippedPhone)) {
    errors.contactPhone = 'Contact phone must contain 10 to 15 digits (e.g., +1-555-234-8910).';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contactEmail.trim())) {
    errors.contactEmail = 'Provide a valid clinical contact email address.';
  }

  const strippedEmergency = input.emergencyContact.replace(/[\s()-]/g, '');
  if (!/^\+?\d{10,15}$/.test(strippedEmergency)) {
    errors.emergencyContact = 'Emergency contact must contain 10 to 15 digits.';
  }

  // EX5: Medical history validation
  const trimmedHistory = input.medicalHistory.trim();
  if (trimmedHistory.length < 12) {
    errors.medicalHistory =
      'Medical history must be at least 12 characters (document prior conditions, surgeries, or "No chronic conditions").';
  } else if (trimmedHistory.length > 600) {
    errors.medicalHistory = 'Medical history summary must not exceed 600 characters.';
  }

  return errors;
}
