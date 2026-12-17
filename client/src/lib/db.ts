export const DEMO_DB_NAME = "MedicalRecordsKeeperDemo";

import Dexie, { type Table } from "dexie";
import { addDays, format } from "date-fns";
import type {
  Patient, Physician, Appointment, Medication, MedicationLog,
  MedicalRecord, Vital, EmergencyContact, Pharmacy, Note, NoteUpdate, CareEntry, MedicalExpense, SpendingPlan,
} from "@shared/schema";
import { buildDemoCareEntries } from "./demo-care";
import {
  SAMPLE_DENTAL_CARD_BACK, SAMPLE_DENTAL_CARD_FRONT,
  SAMPLE_MEDICAL_CARD_BACK, SAMPLE_MEDICAL_CARD_FRONT,
} from "./demo-cards";

class MedicalRecordsDB extends Dexie {
  patients!: Table<Patient, number>;
  physicians!: Table<Physician, number>;
  appointments!: Table<Appointment, number>;
  medications!: Table<Medication, number>;
  medicationLogs!: Table<MedicationLog, number>;
  medicalRecords!: Table<MedicalRecord, number>;
  vitals!: Table<Vital, number>;
  emergencyContacts!: Table<EmergencyContact, number>;
  pharmacies!: Table<Pharmacy, number>;
  notes!: Table<Note, number>;
  noteUpdates!: Table<NoteUpdate, number>;
  careEntries!: Table<CareEntry, number>;
  medicalExpenses!: Table<MedicalExpense, number>;
  spendingPlans!: Table<SpendingPlan, number>;

  constructor() {
    // Demo uses its own database name. The paid app (same origin, cleartrackapps.com)
    // stores real records in "MedicalRecordsKeeper", so the demo must never touch that name.
    super(DEMO_DB_NAME);
    this.version(1).stores({
      patients: "++id",
      physicians: "++id, patientId",
      appointments: "++id, patientId",
      medications: "++id, patientId",
      medicationLogs: "++id, medicationId",
      medicalRecords: "++id, patientId",
      vitals: "++id, patientId",
      emergencyContacts: "++id, patientId",
      pharmacies: "++id, patientId",
    });

    // This migration only adds note stores. Existing stores and their indexes are
    // declared exactly as version 1 so an upgrade never rewrites local rows.
    this.version(2).stores({
      patients: "++id",
      physicians: "++id, patientId",
      appointments: "++id, patientId",
      medications: "++id, patientId",
      medicationLogs: "++id, medicationId",
      medicalRecords: "++id, patientId",
      vitals: "++id, patientId",
      emergencyContacts: "++id, patientId",
      pharmacies: "++id, patientId",
      notes: "++id, patientId, date, flaggedForDoctor",
      noteUpdates: "++id, noteId, date",
    });

    // MedRecords Care: adds only the careEntries table, matching the full app.
    this.version(3).stores({
      patients: "++id",
      physicians: "++id, patientId",
      appointments: "++id, patientId",
      medications: "++id, patientId",
      medicationLogs: "++id, medicationId",
      medicalRecords: "++id, patientId",
      vitals: "++id, patientId",
      emergencyContacts: "++id, patientId",
      pharmacies: "++id, patientId",
      notes: "++id, patientId, date, flaggedForDoctor",
      noteUpdates: "++id, noteId, date",
      careEntries: "++id, patientId, at, [patientId+at], sourceId",
    });

    // Medical Spending: adds only the expense and yearly plan tables, matching the full app.
    this.version(4).stores({
      patients: "++id",
      physicians: "++id, patientId",
      appointments: "++id, patientId",
      medications: "++id, patientId",
      medicationLogs: "++id, medicationId",
      medicalRecords: "++id, patientId",
      vitals: "++id, patientId",
      emergencyContacts: "++id, patientId",
      pharmacies: "++id, patientId",
      notes: "++id, patientId, date, flaggedForDoctor",
      noteUpdates: "++id, noteId, date",
      careEntries: "++id, patientId, at, [patientId+at], sourceId",
      medicalExpenses: "++id, patientId, date",
      spendingPlans: "++id, &year",
    });
  }
}

export const db = new MedicalRecordsDB();

/**
 * Seed the demo patient if the DB is empty. main.tsx drops the whole database on
 * every page load, so this runs on each refresh and the demo always starts from
 * the same fictional sample data.
 */
export async function ensureDemoData(): Promise<void> {
  const count = await db.patients.count();
  if (count > 0) return;

  const patientId = await db.patients.add({
    name: "Jamie Rivera",
    relationship: "Self",
    dateOfBirth: "1985-04-12",
    color: "#3b82f6",
    bloodType: "O+",
    height: `5'7"`,
    allergies: "Penicillin (hives), shellfish",
    conditions: "Seasonal asthma — rescue inhaler as needed",
    insuranceCardFront: SAMPLE_MEDICAL_CARD_FRONT,
    insuranceCardBack: SAMPLE_MEDICAL_CARD_BACK,
    insuranceCarrier: "Northwind Mutual Health",
    insurancePlanType: "PPO Family",
    insuranceMemberId: "SMPL-0123-4567",
    insuranceGroupNumber: "SAMPLE-0001",
    insuranceRxBin: "009999",
    insuranceRxPcn: "SMPLPCN",
    insuranceRxGroup: "NWSMP01",
    insurancePhone: "(555) 018-2400",
    insurancePolicyHolder: "Jamie Rivera",
    insuranceEffectiveDate: "2026-01-01",
    dentalCardFront: SAMPLE_DENTAL_CARD_FRONT,
    dentalCardBack: SAMPLE_DENTAL_CARD_BACK,
    dentalCarrier: "Silverpine Dental Guild",
    dentalPlanType: "DPPO Family",
    dentalMemberId: "SMPL-DEN-7788",
    dentalGroupNumber: "SAMPLE-D002",
    dentalPhone: "(555) 019-3300",
    dentalPolicyHolder: "Jamie Rivera",
    dentalEffectiveDate: "2026-01-01",
  });

  const physicianId = await db.physicians.add({
    patientId,
    name: "Dr. Elena Ramirez",
    specialty: "Family Medicine",
    phone: "(555) 018-3100",
    fax: null,
    email: "office@cedarpark.example",
    website: "cedarparkfamily.example",
    address: "820 Cedar Park Way",
    city: "Springfield",
    state: "ST",
    zip: "00000",
    npi: null,
    notes: null,
  });

  await db.patients.update(patientId, { primaryPhysicianId: physicianId });

  await db.appointments.bulkAdd([
    {
      // Three weeks from the visitor's first visit, so the demo always has an upcoming visit.
      patientId, physicianId, title: "Annual wellness visit", date: format(addDays(new Date(), 21), "yyyy-MM-dd"), time: "09:30",
      location: "Cedar Park Family Clinic", type: "Checkup", status: "upcoming",
      notes: "Routine annual visit.", reminderDate: format(addDays(new Date(), 20), "yyyy-MM-dd"),
    },
    {
      patientId, physicianId, title: "Spring medication review", date: "2026-05-14", time: "14:00",
      location: "Cedar Park Family Clinic", type: "Follow-up", status: "completed",
      notes: "Reviewed seasonal asthma plan.", reminderDate: null,
    },
  ]);
  // A sample record attached to the past visit, so the demo shows record chips.
  const springVisit = await db.appointments.where("patientId").equals(patientId)
    .filter((a) => a.title === "Spring medication review").first();
  await db.medicalRecords.add({
    patientId, title: "Asthma action plan", category: "condition", date: "2026-05-14",
    physicianId, description: "Updated rescue inhaler plan for spring allergy season.",
    notes: "From appointment on May 14, 2026", imageUrl: null,
    appointmentId: springVisit?.id ?? null,
  });

  const hydrationNoteId = await db.notes.add({
    patientId, date: "2026-08-06", category: "Symptom",
    text: "Noticed a mild scratchy throat after spending time outdoors. Rest and warm tea helped.",
    flaggedForDoctor: true, flaggedPhysicianId: physicianId, createdAt: "2026-08-06T19:15:00",
  });
  await db.noteUpdates.add({
    noteId: hydrationNoteId, date: "2026-08-08",
    text: "Feeling back to normal; no further symptoms after two days.", createdAt: "2026-08-08T18:30:00",
  });
  await db.notes.bulkAdd([
    {
      patientId, date: "2026-08-02", category: "Sleep",
      text: "Slept lightly after a late cup of coffee. Returned to the usual schedule the next night.",
      flaggedForDoctor: false, flaggedPhysicianId: null, createdAt: "2026-08-02T20:45:00",
    },
    {
      patientId, date: "2026-07-28", category: "Appetite / diet",
      text: "Packed lunches more often this week and felt more energized in the afternoon.",
      flaggedForDoctor: false, flaggedPhysicianId: null, createdAt: "2026-07-28T12:10:00",
    },
  ]);

  // MedRecords Care sample: a fictional parent Jamie helps care for, with
  // health conditions and a few days of care-log entries.
  const roseId = await db.patients.add({
    name: "Rose Rivera",
    relationship: "Mother",
    dateOfBirth: "1946-09-03",
    color: "#8b5cf6",
    bloodType: "A+",
    height: `5'3"`,
    allergies: "Sulfa drugs",
    conditions: null,
    careConditions: ["heart-failure", "dementia", "diabetes"],
    cancerType: null,
    careConditionOther: null,
    careConditionsShared: true,
  });
  await db.careEntries.bulkAdd(buildDemoCareEntries(roseId));

  // Medical Spending sample: fictional 2026 costs for Jamie (HSA plan) and Rose.
  const exp = (
    pid: number, date: string, description: string, category: string, amount: number,
    paidFrom: string, toward: boolean, extra: Partial<MedicalExpense> = {},
  ): Omit<MedicalExpense, "id"> => ({
    patientId: pid, date, description, category, amount, paidFrom,
    towardDeductible: toward, towardOopMax: toward,
    reimburseFrom: null, reimburseStatus: "none", receipt: null, notes: null,
    createdAt: `${date}T12:00:00`, ...extra,
  });
  await db.medicalExpenses.bulkAdd([
    exp(patientId, "2026-02-10", "Urgent care, asthma flare", "urgent", 185, "hsa", true, { billed: 310, insurancePaid: 125 }),
    exp(patientId, "2026-02-10", "Albuterol rescue inhaler", "prescription", 45, "hsa", true),
    exp(patientId, "2026-04-22", "Dr. Ramirez follow-up visit", "doctor", 140, "pocket", true, { billed: 220, insurancePaid: 80, reimburseFrom: "hsa", reimburseStatus: "to-submit" }),
    exp(patientId, "2026-06-03", "Dental cleaning and filling", "dental", 135, "hsa", false),
    exp(patientId, "2026-08-19", "Eye exam and glasses", "vision", 210, "pocket", false, { reimburseFrom: "hsa", reimburseStatus: "submitted" }),
    exp(patientId, "2026-10-07", "Lung function test", "lab", 320, "hsa", true, { billed: 540, insurancePaid: 220 }),
    exp(patientId, "2026-11-12", "Allergy medicine", "otc", 28.5, "pocket", false),
    exp(roseId, "2026-09-15", "Cardiology checkup copay", "specialist", 40, "pocket", false),
    exp(roseId, "2026-11-03", "Heart medication refill", "prescription", 62, "pocket", false),
  ]);
  await db.spendingPlans.add({
    year: 2026,
    hsaCoverage: "family", hsaCatchUp: false, hsaContributed: 5200, hsaStartBalance: 1800,
    fsaElection: null, fsaCarryover: null, fsaDeadline: null, hraAmount: null,
    familyDeductible: null, familyOopMax: null,
    people: { [String(patientId)]: { deductible: 1500, oopMax: 4000 } },
  });
}

// ==================== CRUD helpers ====================

// --- Patients ---
export async function getPatients(): Promise<Patient[]> {
  return db.patients.toArray();
}
export async function getPatient(id: number): Promise<Patient | undefined> {
  return db.patients.get(id);
}
export async function createPatient(data: Omit<Patient, "id">): Promise<Patient> {
  const id = await db.patients.add(data as Patient);
  return { ...data, id } as Patient;
}
export async function updatePatient(id: number, data: Partial<Patient>): Promise<Patient> {
  await db.patients.update(id, data);
  return (await db.patients.get(id))!;
}
export async function deletePatient(id: number): Promise<void> {
  // Cascade delete all related data
  await db.pharmacies.where("patientId").equals(id).delete();
  await db.emergencyContacts.where("patientId").equals(id).delete();
  await db.vitals.where("patientId").equals(id).delete();
  await db.medicalRecords.where("patientId").equals(id).delete();
  const meds = await db.medications.where("patientId").equals(id).toArray();
  for (const med of meds) {
    if (med.id) await db.medicationLogs.where("medicationId").equals(med.id).delete();
  }
  await db.medications.where("patientId").equals(id).delete();
  await db.appointments.where("patientId").equals(id).delete();
  const notes = await db.notes.where("patientId").equals(id).toArray();
  const noteIds = notes.flatMap((note) => note.id === undefined ? [] : [note.id]);
  if (noteIds.length > 0) await db.noteUpdates.where("noteId").anyOf(noteIds).delete();
  await db.notes.where("patientId").equals(id).delete();
  await db.physicians.where("patientId").equals(id).delete();
  await db.careEntries.where("patientId").equals(id).delete();
  await db.medicalExpenses.where("patientId").equals(id).delete();
  await db.patients.delete(id);
}

// --- Physicians ---
export async function getPhysicians(patientId: number): Promise<Physician[]> {
  return db.physicians.where("patientId").equals(patientId).toArray();
}
export async function getPhysician(id: number): Promise<Physician | undefined> {
  return db.physicians.get(id);
}
export async function createPhysician(data: Omit<Physician, "id">): Promise<Physician> {
  const id = await db.physicians.add(data as Physician);
  return { ...data, id } as Physician;
}
export async function updatePhysician(id: number, data: Partial<Physician>): Promise<Physician> {
  await db.physicians.update(id, data);
  return (await db.physicians.get(id))!;
}
export async function deletePhysician(id: number): Promise<void> {
  await db.physicians.delete(id);
}

// --- Appointments ---
export async function getAppointments(patientId: number): Promise<Appointment[]> {
  const list = await db.appointments.where("patientId").equals(patientId).toArray();
  return list.sort((a, b) => b.date.localeCompare(a.date));
}
export async function getAppointment(id: number): Promise<Appointment | undefined> {
  return db.appointments.get(id);
}
export async function createAppointment(data: Omit<Appointment, "id">): Promise<Appointment> {
  const id = await db.appointments.add(data as Appointment);
  return { ...data, id } as Appointment;
}
export async function updateAppointment(id: number, data: Partial<Appointment>): Promise<Appointment> {
  await db.appointments.update(id, data);
  return (await db.appointments.get(id))!;
}
export async function deleteAppointment(id: number): Promise<void> {
  await db.appointments.delete(id);
  // Records attached to it stay; they just stop pointing at a visit that's gone.
  await db.medicalRecords.filter((r) => r.appointmentId === id).modify({ appointmentId: null });
}

export const NOTE_CATEGORIES = [
  "Observation", "Symptom", "Injury", "Illness", "Medication reaction",
  "Behavior / mood", "Appetite / diet", "Sleep", "Digestion", "Skin", "Other",
] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export function noteCategory(note: Pick<Note, "category">): NoteCategory {
  return NOTE_CATEGORIES.includes(note.category as NoteCategory) ? note.category as NoteCategory : "Observation";
}

export function noteIsFlaggedForDoctor(note: Pick<Note, "flaggedForDoctor">): boolean {
  return note.flaggedForDoctor === true;
}

export async function getNotes(patientId: number): Promise<Note[]> {
  const list = await db.notes.where("patientId").equals(patientId).toArray();
  return list.map((note) => ({ ...note, category: noteCategory(note), flaggedForDoctor: noteIsFlaggedForDoctor(note), flaggedPhysicianId: note.flaggedPhysicianId ?? null }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export async function createNote(data: Omit<Note, "id">): Promise<Note> {
  const flaggedForDoctor = noteIsFlaggedForDoctor(data);
  const note: Note = { ...data, category: noteCategory(data), flaggedForDoctor, flaggedPhysicianId: flaggedForDoctor && typeof data.flaggedPhysicianId === "number" ? data.flaggedPhysicianId : null };
  const id = await db.notes.add(note);
  return { ...note, id };
}

export async function updateNote(id: number, data: Partial<Note>): Promise<Note> {
  await db.notes.update(id, data);
  return (await db.notes.get(id))!;
}

export async function deleteNote(id: number): Promise<void> {
  await db.transaction("rw", db.notes, db.noteUpdates, async () => {
    await db.noteUpdates.where("noteId").equals(id).delete();
    await db.notes.delete(id);
  });
}

export async function getNoteUpdates(noteIds: number[]): Promise<NoteUpdate[]> {
  if (noteIds.length === 0) return [];
  return (await db.noteUpdates.where("noteId").anyOf(noteIds).toArray())
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export async function createNoteUpdate(data: Omit<NoteUpdate, "id">): Promise<NoteUpdate> {
  const id = await db.noteUpdates.add(data as NoteUpdate);
  return { ...data, id };
}

export async function updateNoteUpdate(id: number, data: Partial<NoteUpdate>): Promise<NoteUpdate> {
  await db.noteUpdates.update(id, data);
  return (await db.noteUpdates.get(id))!;
}

export async function deleteNoteUpdate(id: number): Promise<void> {
  await db.noteUpdates.delete(id);
}

// --- Medications ---
export async function getMedications(patientId: number): Promise<Medication[]> {
  return db.medications.where("patientId").equals(patientId).toArray();
}
export async function getMedication(id: number): Promise<Medication | undefined> {
  return db.medications.get(id);
}
export async function createMedication(data: Omit<Medication, "id">): Promise<Medication> {
  const id = await db.medications.add(data as Medication);
  return { ...data, id } as Medication;
}
export async function updateMedication(id: number, data: Partial<Medication>): Promise<Medication> {
  await db.medications.update(id, data);
  return (await db.medications.get(id))!;
}
export async function deleteMedication(id: number): Promise<void> {
  await db.medicationLogs.where("medicationId").equals(id).delete();
  await db.medications.delete(id);
}

// --- Medication Logs ---
export async function getMedicationLogs(medicationId?: number): Promise<MedicationLog[]> {
  if (medicationId) {
    const list = await db.medicationLogs.where("medicationId").equals(medicationId).toArray();
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }
  const list = await db.medicationLogs.toArray();
  return list.sort((a, b) => b.date.localeCompare(a.date));
}
export async function createMedicationLog(data: Omit<MedicationLog, "id">): Promise<MedicationLog> {
  const id = await db.medicationLogs.add(data as MedicationLog);
  return { ...data, id } as MedicationLog;
}
export async function deleteMedicationLog(id: number): Promise<void> {
  await db.medicationLogs.delete(id);
}

// --- Medical Records ---
export async function getMedicalRecords(patientId: number): Promise<MedicalRecord[]> {
  const list = await db.medicalRecords.where("patientId").equals(patientId).toArray();
  return list.sort((a, b) => b.date.localeCompare(a.date));
}
export async function getMedicalRecord(id: number): Promise<MedicalRecord | undefined> {
  return db.medicalRecords.get(id);
}
export async function createMedicalRecord(data: Omit<MedicalRecord, "id">): Promise<MedicalRecord> {
  const id = await db.medicalRecords.add(data as MedicalRecord);
  return { ...data, id } as MedicalRecord;
}
export async function updateMedicalRecord(id: number, data: Partial<MedicalRecord>): Promise<MedicalRecord> {
  await db.medicalRecords.update(id, data);
  return (await db.medicalRecords.get(id))!;
}
export async function deleteMedicalRecord(id: number): Promise<void> {
  await db.medicalRecords.delete(id);
}

// --- Vitals ---
export async function getVitals(patientId: number): Promise<Vital[]> {
  const list = await db.vitals.where("patientId").equals(patientId).toArray();
  // Newest day first; within a day, latest time first, then most recently entered.
  return list.sort((a, b) =>
    b.date.localeCompare(a.date) ||
    (b.time || "").localeCompare(a.time || "") ||
    (b.id ?? 0) - (a.id ?? 0),
  );
}
export async function createVital(data: Omit<Vital, "id">): Promise<Vital> {
  const id = await db.vitals.add(data as Vital);
  return { ...data, id } as Vital;
}
export async function deleteVital(id: number): Promise<void> {
  await db.vitals.delete(id);
}

// --- Emergency Contacts ---
export async function getEmergencyContacts(patientId: number): Promise<EmergencyContact[]> {
  return db.emergencyContacts.where("patientId").equals(patientId).toArray();
}
export async function createEmergencyContact(data: Omit<EmergencyContact, "id">): Promise<EmergencyContact> {
  const id = await db.emergencyContacts.add(data as EmergencyContact);
  return { ...data, id } as EmergencyContact;
}
export async function updateEmergencyContact(id: number, data: Partial<EmergencyContact>): Promise<EmergencyContact> {
  await db.emergencyContacts.update(id, data);
  return (await db.emergencyContacts.get(id))!;
}
export async function deleteEmergencyContact(id: number): Promise<void> {
  await db.emergencyContacts.delete(id);
}

// --- Pharmacies ---
export async function getPharmacies(patientId: number): Promise<Pharmacy[]> {
  return db.pharmacies.where("patientId").equals(patientId).toArray();
}
export async function getPharmacy(id: number): Promise<Pharmacy | undefined> {
  return db.pharmacies.get(id);
}
export async function createPharmacy(data: Omit<Pharmacy, "id">): Promise<Pharmacy> {
  const id = await db.pharmacies.add(data as Pharmacy);
  return { ...data, id } as Pharmacy;
}
export async function updatePharmacy(id: number, data: Partial<Pharmacy>): Promise<Pharmacy> {
  await db.pharmacies.update(id, data);
  return (await db.pharmacies.get(id))!;
}
export async function deletePharmacy(id: number): Promise<void> {
  await db.pharmacies.delete(id);
}

// --- Care log (MedRecords Care) ---
/** Entries for one person between two local stamps (inclusive start, exclusive end), newest first. */
export async function getCareEntries(patientId: number, fromIso: string, toIso: string): Promise<CareEntry[]> {
  const list = await db.careEntries
    .where("[patientId+at]")
    .between([patientId, fromIso], [patientId, toIso], true, false)
    .toArray();
  return list.sort((a, b) => b.at.localeCompare(a.at) || (b.id ?? 0) - (a.id ?? 0));
}
export async function createCareEntry(data: Omit<CareEntry, "id">): Promise<CareEntry> {
  const id = await db.careEntries.add(data as CareEntry);
  return { ...data, id } as CareEntry;
}
export async function updateCareEntry(id: number, data: Partial<CareEntry>): Promise<CareEntry> {
  await db.careEntries.update(id, data);
  return (await db.careEntries.get(id))!;
}
export async function deleteCareEntry(id: number): Promise<void> {
  await db.careEntries.delete(id);
}
/** People with at least one care-log entry (demo uses this to point visitors at the sample). */
export async function getCarePatientIds(): Promise<number[]> {
  const all = await db.careEntries.toArray();
  return Array.from(new Set(all.map((e) => e.patientId)));
}

// --- Medical Spending ---
/** Every expense dated in `year`, all people, newest first. */
export async function getExpensesForYear(year: number): Promise<MedicalExpense[]> {
  const list = await db.medicalExpenses
    .where("date")
    .between(`${year}-01-01`, `${year}-12-31\uffff`, true, true)
    .toArray();
  return list.sort((a, b) => b.date.localeCompare(a.date) || (b.id ?? 0) - (a.id ?? 0));
}
/** Years that have at least one expense, newest first. */
export async function getExpenseYears(): Promise<number[]> {
  const keys = (await db.medicalExpenses.orderBy("date").uniqueKeys()) as string[];
  const years = new Set<number>();
  for (const k of keys) {
    const y = Number(String(k).slice(0, 4));
    if (y) years.add(y);
  }
  return Array.from(years).sort((a, b) => b - a);
}
export async function createExpense(data: Omit<MedicalExpense, "id">): Promise<MedicalExpense> {
  const id = await db.medicalExpenses.add(data as MedicalExpense);
  return { ...data, id } as MedicalExpense;
}
export async function updateExpense(id: number, data: Partial<MedicalExpense>): Promise<MedicalExpense> {
  await db.medicalExpenses.update(id, data);
  return (await db.medicalExpenses.get(id))!;
}
export async function deleteExpense(id: number): Promise<void> {
  await db.medicalExpenses.delete(id);
}
export async function getSpendingPlan(year: number): Promise<SpendingPlan | null> {
  return (await db.spendingPlans.where("year").equals(year).first()) ?? null;
}
export async function saveSpendingPlan(plan: SpendingPlan): Promise<SpendingPlan> {
  const existing = await db.spendingPlans.where("year").equals(plan.year).first();
  const { id, ...rest } = plan;
  if (existing?.id) {
    await db.spendingPlans.update(existing.id, rest);
    return (await db.spendingPlans.get(existing.id))!;
  }
  const newId = await db.spendingPlans.add(rest as SpendingPlan);
  return { ...rest, id: newId } as SpendingPlan;
}

// ==================== Backup ====================
export async function exportAllData() {
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    patients: await db.patients.toArray(),
    physicians: await db.physicians.toArray(),
    appointments: await db.appointments.toArray(),
    medications: await db.medications.toArray(),
    medicationLogs: await db.medicationLogs.toArray(),
    medicalRecords: await db.medicalRecords.toArray(),
    vitals: await db.vitals.toArray(),
    emergencyContacts: await db.emergencyContacts.toArray(),
    pharmacies: await db.pharmacies.toArray(),
    notes: await db.notes.toArray(),
    noteUpdates: await db.noteUpdates.toArray(),
    careEntries: await db.careEntries.toArray(),
    medicalExpenses: await db.medicalExpenses.toArray(),
    spendingPlans: await db.spendingPlans.toArray(),
  };
}

export async function importAllData(data: any): Promise<void> {
  // Clear everything
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });

  // Import patients (or create default for v1 backups)
  const patientIdMap: Record<number, number> = {};
  if (data.patients?.length) {
    for (const p of data.patients) {
      const oldId = p.id;
      const { id, ...rest } = p;
      const newId = await db.patients.add(rest);
      patientIdMap[oldId] = newId;
    }
  } else {
    const newId = await db.patients.add({ name: "My Records", relationship: "Self", dateOfBirth: null, color: "#3b82f6" });
    patientIdMap[1] = newId;
  }

  // Import physicians
  const physicianIdMap: Record<number, number> = {};
  if (data.physicians?.length) {
    for (const p of data.physicians) {
      const oldId = p.id;
      const { id, ...rest } = p;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      const newId = await db.physicians.add(rest);
      physicianIdMap[oldId] = newId;
    }
  }

  // Import appointments
  const appointmentIdMap: Record<number, number> = {};
  if (data.appointments?.length) {
    for (const a of data.appointments) {
      const oldId = a.id;
      const { id, ...rest } = a;
      if (rest.physicianId && physicianIdMap[rest.physicianId]) {
        rest.physicianId = physicianIdMap[rest.physicianId];
      }
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      const newId = await db.appointments.add(rest);
      if (oldId != null) appointmentIdMap[oldId] = newId;
    }
  }

  // Import medications
  const medicationIdMap: Record<number, number> = {};
  if (data.medications?.length) {
    for (const m of data.medications) {
      const oldId = m.id;
      const { id, ...rest } = m;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      const newId = await db.medications.add(rest);
      medicationIdMap[oldId] = newId;
    }
  }

  // Import medication logs
  if (data.medicationLogs?.length) {
    for (const l of data.medicationLogs) {
      const { id, ...rest } = l;
      if (rest.medicationId && medicationIdMap[rest.medicationId]) {
        rest.medicationId = medicationIdMap[rest.medicationId];
      }
      await db.medicationLogs.add(rest);
    }
  }

  // Import medical records
  if (data.medicalRecords?.length) {
    for (const r of data.medicalRecords) {
      const { id, ...rest } = r;
      if (rest.physicianId && physicianIdMap[rest.physicianId]) {
        rest.physicianId = physicianIdMap[rest.physicianId];
      }
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      // Appointments get new ids on restore, so carry the link across.
      if (rest.appointmentId != null) rest.appointmentId = appointmentIdMap[rest.appointmentId] ?? null;
      await db.medicalRecords.add(rest);
    }
  }

  // Import vitals
  if (data.vitals?.length) {
    for (const v of data.vitals) {
      const { id, ...rest } = v;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      await db.vitals.add(rest);
    }
  }

  // Import emergency contacts
  if (data.emergencyContacts?.length) {
    for (const c of data.emergencyContacts) {
      const { id, ...rest } = c;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      await db.emergencyContacts.add(rest);
    }
  }

  // Import pharmacies
  if (data.pharmacies?.length) {
    for (const p of data.pharmacies) {
      const { id, ...rest } = p;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      await db.pharmacies.add(rest);
    }
  }

  // Import notes before their follow-ups so reassigned IDs remain linked. Missing
  // feature fields are intentionally left absent and read as safe defaults.
  const noteIdMap: Record<number, number> = {};
  if (data.notes?.length) {
    for (const note of data.notes) {
      const oldId = note.id;
      const { id, ...rest } = note;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      rest.flaggedPhysicianId = rest.flaggedPhysicianId && physicianIdMap[rest.flaggedPhysicianId]
        ? physicianIdMap[rest.flaggedPhysicianId] : null;
      const newId = await db.notes.add(rest);
      if (typeof oldId === "number") noteIdMap[oldId] = newId;
    }
  }
  if (data.noteUpdates?.length) {
    for (const update of data.noteUpdates) {
      const { id, ...rest } = update;
      const remappedNoteId = noteIdMap[rest.noteId];
      if (remappedNoteId) await db.noteUpdates.add({ ...rest, noteId: remappedNoteId });
    }
  }
  // MedRecords Care log entries (backups from the full app include them).
  if (data.careEntries?.length) {
    for (const entry of data.careEntries) {
      const { id, ...rest } = entry;
      rest.patientId = patientIdMap[rest.patientId] || patientIdMap[1] || 1;
      await db.careEntries.add(rest);
    }
  }
}
