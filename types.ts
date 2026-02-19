
export enum Role {
  DOCTOR = 'DOCTOR',
  ASSISTANT = 'ASSISTANT'
}

export interface User {
  id: string;
  name: string;
  role: Role;
}

export enum PatientStatus {
  WAITING = 'WAITING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED'
}

export interface MedicalFile {
  name: string;
  type: string;
  data: string; // Base64
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  phone: string;
  status: PatientStatus;
  notes: string;
  diagnosis?: string;
  files: MedicalFile[];
  createdAt: string;
  assignedDoctor?: string; // New field for doctor assignment
}

export interface AppState {
  currentUser: User | null;
  patients: Patient[];
}
