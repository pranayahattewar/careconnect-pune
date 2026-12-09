export type UserRole = 'patient' | 'provider' | 'volunteer';
export type Language = 'en' | 'hi' | 'mr';

export type Specialization =
  | 'General Physician'
  | 'Cardiologist'
  | 'Dermatologist'
  | 'Pediatrician'
  | 'Orthopedic'
  | 'Gynecologist'
  | 'ENT'
  | 'Neurologist';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  city: string;
  area: string;
  phone: string;
  hospitalId?: string;
  points?: number;
  badges?: string[];
  ratingAvg?: number;
  ratingCount?: number;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export interface HealthPassport {
  userId: string;
  bloodGroup: BloodGroup;
  allergies: string[];
  conditions: string[];
  emergencyContacts: EmergencyContact[];
  medications: string[];
  shareOnSos?: boolean;
}

export interface Hospital {
  id: string;
  name: string;
  type: 'hospital' | 'clinic' | 'blood_bank' | 'pharmacy';
  area: string;
  city: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  rating: number;
  open24x7: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: Specialization;
  hospitalId: string;
  experienceYears: number;
  rating: number;
  area: string;
  city: string;
  languages: string[];
  fee: number;
}

export interface Slot {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  isBooked: boolean;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  refCode: string;
  patientId: string;
  doctorId: string;
  slotId: string;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface Donor {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  area: string;
  city: string;
  phone: string;
  available: boolean;
  lastDonated: string; // ISO date
  verified: boolean;
}

export interface ProviderEntry {
  id: string;
  name: string;
  assistanceType: 'blood' | 'medicine' | 'other';
  area: string;
  city: string;
  phone: string;
  available: boolean;
  verified: boolean;
  description?: string;
}

export type UrgencyLevel = 'normal' | 'urgent' | 'emergency';

export interface AssistanceRequest {
  id: string;
  userId: string;
  type: 'blood' | 'medicine' | 'other';
  bloodGroup?: BloodGroup;
  city: string;
  area: string;
  details: string;
  urgency: UrgencyLevel;
  contactPhone: string;
  status: 'open' | 'accepted' | 'fulfilled';
  acceptedBy?: string;
  acceptedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export type SupportRequestType = 'transport' | 'supplies' | 'elderly_care';
export type SupportRequestStatus = 'open' | 'accepted' | 'in_progress' | 'completed';

export interface SupportRequest {
  id: string;
  userId: string;
  type: SupportRequestType;
  details: string;
  pickupArea?: string;
  destinationArea?: string;
  destinationHospitalId?: string;
  address?: string;
  scheduledAt?: string;
  wheelchairNeeded?: boolean;
  urgency?: UrgencyLevel;
  status: SupportRequestStatus;
  volunteerId?: string;
  rating?: number;
  feedback?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SosEvent {
  id: string;
  userId: string;
  kind: string;
  lat: number;
  lng: number;
  createdAt: string;
  status: 'alerted' | 'accepted' | 'en_route' | 'resolved';
  passportSnapshot?: HealthPassport;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ChatAction {
  type:
    | 'navigate'
    | 'search_doctors'
    | 'book_doctor'
    | 'prefill_blood'
    | 'prefill_transport'
    | 'sos';
  label: string;
  params?: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  actions?: ChatAction[];
  createdAt: string;
}

export interface BloodStockMap {
  [hospitalId: string]: Record<BloodGroup, number>;
}

export interface WeeklyTrendPoint {
  week: string;
  appointments: number;
  assistance: number;
  support: number;
}

export interface DbSchema {
  users: User[];
  passports: HealthPassport[];
  hospitals: Hospital[];
  doctors: Doctor[];
  slots: Slot[];
  appointments: Appointment[];
  donors: Donor[];
  providerDirectory: ProviderEntry[];
  assistanceRequests: AssistanceRequest[];
  supportRequests: SupportRequest[];
  sosEvents: SosEvent[];
  notifications: Notification[];
  bloodStock: BloodStockMap;
  weeklyTrends: WeeklyTrendPoint[];
}
