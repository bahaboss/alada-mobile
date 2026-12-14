/**
 * ALADA Mobile — Canonical Backend Contract Types & Enums
 * Matches `.agent/rules/API_CONTRACT.md` 1:1.
 */

export type ISODateString = string;

export const BRAND = {
  name: 'ALADA',
  tagline: 'Gyssagly kömek we saglyk sanly ulgamy',
} as const;

export const MEDICAL_DISCLAIMER =
  'Bu ulgam lukmançylyk kararlaryna goldaw beriji synag prototipidir; hakyky lukmanyň we kliniki barlagyň ornuny tutmaýar.';

export const DEFAULT_BP_THRESHOLD = {
  systolic: 155,
  diastolic: 95,
} as const;

export const SOS_COUNTDOWN_SECONDS = 20;

// ---------------------------------------------------------------------------
// Canonical Enums (Exact Backend Strings)
// ---------------------------------------------------------------------------

export const UserRole = {
  CITIZEN: 'CITIZEN',
  DISPATCHER: 'DISPATCHER',
  DOCTOR: 'DOCTOR',
  ADMIN: 'ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Region = {
  ASHGABAT: 'ASHGABAT',
  ARKADAG: 'ARKADAG',
  AHAL: 'AHAL',
  BALKAN: 'BALKAN',
  DASHOGUZ: 'DASHOGUZ',
  LEBAP: 'LEBAP',
  MARY: 'MARY',
} as const;
export type Region = (typeof Region)[keyof typeof Region];

export const REGION_LABELS_TK: Record<Region, string> = {
  ASHGABAT: 'Aşgabat şäheri',
  ARKADAG: 'Arkadag şäheri',
  AHAL: 'Ahal welaýaty',
  BALKAN: 'Balkan welaýaty',
  DASHOGUZ: 'Daşoguz welaýaty',
  LEBAP: 'Lebap welaýaty',
  MARY: 'Mary welaýaty',
};

export const Gender = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const GENDER_LABELS_TK: Record<Gender, string> = {
  MALE: 'Erkek',
  FEMALE: 'Zenan',
};

export const BloodType = {
  A_POS: 'A_POS',
  A_NEG: 'A_NEG',
  B_POS: 'B_POS',
  B_NEG: 'B_NEG',
  AB_POS: 'AB_POS',
  AB_NEG: 'AB_NEG',
  O_POS: 'O_POS',
  O_NEG: 'O_NEG',
} as const;
export type BloodType = (typeof BloodType)[keyof typeof BloodType];

export const BLOOD_TYPE_LABELS: Record<BloodType, string> = {
  O_POS: 'I+',
  O_NEG: 'I−',
  A_POS: 'II+',
  A_NEG: 'II−',
  B_POS: 'III+',
  B_NEG: 'III−',
  AB_POS: 'IV+',
  AB_NEG: 'IV−',
};

export const VisionLevel = {
  GOOD: 'GOOD',
  MODERATE: 'MODERATE',
  LOW: 'LOW',
  BLIND: 'BLIND',
} as const;
export type VisionLevel = (typeof VisionLevel)[keyof typeof VisionLevel];

export const VISION_LEVEL_LABELS_TK: Record<VisionLevel, string> = {
  GOOD: 'Gowy',
  MODERATE: 'Ortaça',
  LOW: 'Pes (Zreniýa pes)',
  BLIND: 'Görmeýär',
};

export const DisabilityLevel = {
  NONE: 'NONE',
  GROUP_1: 'GROUP_1',
  GROUP_2: 'GROUP_2',
  GROUP_3: 'GROUP_3',
} as const;
export type DisabilityLevel = (typeof DisabilityLevel)[keyof typeof DisabilityLevel];

export const DISABILITY_LEVEL_LABELS_TK: Record<DisabilityLevel, string> = {
  NONE: 'Ýok',
  GROUP_1: 'I topar',
  GROUP_2: 'II topar',
  GROUP_3: 'III topar',
};

export const TelemetrySource = {
  WATCH: 'WATCH',
  ALADA_WATCH: 'ALADA_WATCH',
  HEALTH_CONNECT: 'HEALTH_CONNECT',
  GOOGLE_HEALTH_CONNECT: 'GOOGLE_HEALTH_CONNECT',
  APPLE_HEALTH: 'APPLE_HEALTH',
  APPLE_HEALTHKIT: 'APPLE_HEALTHKIT',
  MANUAL_DEMO: 'MANUAL_DEMO',
} as const;
export type TelemetrySource = (typeof TelemetrySource)[keyof typeof TelemetrySource];

export const EmergencyTrigger = {
  WATCH_SOS: 'WATCH_SOS',
  WATCH_FALL: 'WATCH_FALL',
  MOBILE_SOS: 'MOBILE_SOS',
  BP_ANOMALY: 'BP_ANOMALY',
  GUARDIAN: 'GUARDIAN',
  WEB_SOS: 'WEB_SOS',
  SMS_FALLBACK: 'SMS_FALLBACK',
} as const;
export type EmergencyTrigger = (typeof EmergencyTrigger)[keyof typeof EmergencyTrigger];

export const EmergencyStatus = {
  COUNTDOWN: 'COUNTDOWN',
  CANCELLED: 'CANCELLED',
  PENDING: 'PENDING',
  DISPATCHED: 'DISPATCHED',
  EN_ROUTE: 'EN_ROUTE',
  ARRIVED: 'ARRIVED',
  COMPLETED: 'COMPLETED',
} as const;
export type EmergencyStatus = (typeof EmergencyStatus)[keyof typeof EmergencyStatus];

export const EmergencyPriority = {
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  NORMAL: 'NORMAL',
} as const;
export type EmergencyPriority = (typeof EmergencyPriority)[keyof typeof EmergencyPriority];

export const ChatType = {
  PERSONAL_DOCTOR: 'PERSONAL_DOCTOR',
  DUTY_DOCTOR: 'DUTY_DOCTOR',
  DISPATCHER: 'DISPATCHER',
} as const;
export type ChatType = (typeof ChatType)[keyof typeof ChatType];

// ---------------------------------------------------------------------------
// API Envelope & DTOs
// ---------------------------------------------------------------------------

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface AutoAccessibilityFlags {
  required: boolean;
  recommendedTier: 'standard' | 'elevated' | 'maximum';
  visionLevel: VisionLevel;
  hasDisability: boolean;
  disabilityLevel: DisabilityLevel;
}

export interface PublicUser {
  id: string;
  phone: string;
  email: string | null;
  role: UserRole;
  region: Region;
  specialization: string | null;
  isActive: boolean;
  createdAt: ISODateString;
}

export interface PatientProfileSummary {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  gender?: Gender;
  bloodType: BloodType;
  region: Region;
  address?: string | null;
  visionLevel: VisionLevel;
  hasDisability: boolean;
  disabilityLevel?: DisabilityLevel;
  gpsConsent: boolean;
  gpsLat?: number | null;
  gpsLng?: number | null;
  watchDeviceId?: string | null;
  bpThresholdSys?: number;
  bpThresholdDia?: number;
  allergies?: string | null;
  chronicDiseases?: string | null;
  personalDoctorId?: string | null;
  personalDoctor?: {
    id: string;
    phone?: string;
    specialization?: string | null;
    region?: Region;
  } | null;
  isRegisteredInAladaEmergency?: boolean;
  passportNumber?: string | null;
  biometricVerified?: boolean;
  passportPhotoUrl?: string | null;
  selfiePhotoUrl?: string | null;
  coverPhotoUrl?: string | null;
}

export interface BiometricVerifyResponse {
  verified: boolean;
  verificationCode: string;
  passportNumber: string;
  biometricMethod: 'FACE_ID' | 'FINGERPRINT' | 'PASSPORT_SCAN';
  passportPhotoUrl: string | null;
  selfiePhotoUrl: string | null;
  verifiedAt: ISODateString;
  messageTk: string;
}

export interface AuthSessionData {
  token: string;
  user: PublicUser;
  profile: PatientProfileSummary | null;
  accessibility: AutoAccessibilityFlags;
}

export interface RegisterRequestPayload {
  phone: string;
  email?: string | null;
  password: string;
  firstName: string;
  lastName: string;
  age: number;
  gender: Gender;
  bloodType: BloodType;
  region: Region;
  address?: string | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
  gpsConsent: boolean;
  hasDisability: boolean;
  disabilityLevel: DisabilityLevel;
  visionLevel: VisionLevel;
  allergies?: string | null;
  chronicDiseases?: string | null;
  personalDoctorId?: string | null;
  personalDoctor?: {
    id: string;
    phone?: string;
    specialization?: string | null;
    region?: Region;
  } | null;
  isRegisteredInAladaEmergency: boolean;
  passportNumber?: string | null;
  biometricVerified?: boolean;
  passportPhotoUrl?: string | null;
  passportPhotoDataUrl?: string | null;
  selfiePhotoUrl?: string | null;
  coverPhotoUrl?: string | null;
  selfiePhotoDataUrl?: string | null;
}

export interface LoginRequestPayload {
  identifier?: string;
  passportNumber?: string;
  password: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface TelemetryPayload {
  id: string;
  profileId: string;
  patientName?: string;
  source: TelemetrySource;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  spo2: number | null;
  location: GeoPoint | null;
  isAnomaly: boolean;
  autoSosCallId?: string | null;
  recordedAt: ISODateString;
}

export interface EmergencyCallPayload {
  id: string;
  profileId: string;
  patientName: string;
  triggeredBy: EmergencyTrigger;
  status: EmergencyStatus;
  priority: EmergencyPriority;
  region: Region;
  location: GeoPoint | null;
  symptoms: string | null;
  latestBp: string | null;
  latestHr: number | null;
  assignedBrigadeId: string | null;
  assignedBrigadeCode?: string | null;
  targetHospitalId: string | null;
  countdownSeconds?: number;
  countdownExpiresAt?: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface EmergencyStatusChangePayload {
  emergencyId: string;
  previousStatus: EmergencyStatus;
  status: EmergencyStatus;
  assignedBrigadeId: string | null;
  assignedBrigadeCode?: string | null;
  targetHospitalId?: string | null;
  updatedAt: ISODateString;
  call?: EmergencyCallPayload;
}

export interface BrigadeLocationPayload {
  brigadeId: string;
  code: string;
  region: Region;
  status: string;
  location: GeoPoint;
  remainingEtaMin?: number;
  progressPercent?: number;
  emergencyId: string | null;
  updatedAt: ISODateString;
}

export interface ReminderDuePayload {
  reminderId: string;
  profileId: string;
  patientName: string;
  medicineName: string;
  dosage: string;
  scheduledTime: string;
  triggeredAt: ISODateString;
}

export interface ReminderMissedGuardianPayload {
  reminderId: string;
  profileId: string;
  wardName: string;
  relation: string;
  medicineName: string;
  dosage: string;
  scheduledTime: string;
  escalatedAt: ISODateString;
  messageTk: string;
}

export interface ChatMessagePayload {
  id: string;
  senderId: string;
  receiverId: string;
  chatType: ChatType;
  message: string;
  isRead: boolean;
  createdAt: ISODateString;
}

export interface WardDependentItem {
  id: string;
  guardianUserId: string;
  wardProfileId: string;
  relation: string;
  isElderlyPriority: boolean;
  watchDeviceId: string | null;
  bpThresholdSys: number;
  bpThresholdDia: number;
  wardProfile: PatientProfileSummary & {
    telemetry?: TelemetryPayload[];
    emergencyCalls?: EmergencyCallPayload[];
  };
}

export interface MedicationReminderItem {
  id: string;
  profileId: string;
  patientName?: string;
  medicineName: string;
  dosage: string;
  scheduleTimes: string[];
  takenLogs: Array<{ scheduledFor: string; takenAt: string }>;
  isActive: boolean;
  createdAt?: ISODateString;
}

export interface PharmacyAiResult {
  triage: {
    severity: 'CRITICAL_SOS' | 'MODERATE' | 'LOW';
    recommendImmediateSos: boolean;
    categoryTk: string;
    firstAidSteps: string[];
    otcGuidance: string[];
    patientSafetyAlertsTk: string[];
  };
  nearestPharmacies24x7: Array<{
    id: string;
    name: string;
    regionLabelTk: string;
    address: string;
    phone: string | null;
    distanceKm: number;
    availableMedicines: string[];
  }>;
  nearestHospitals: Array<{
    id: string;
    name: string;
    regionLabelTk: string;
    address: string;
    phone: string | null;
    distanceKm: number;
    departments: string[];
  }>;
  herbalGuidance?: {
    aiMode: 'LLM_RAG' | 'LOCAL_RAG';
    summaryTk: string;
    recommendations: Array<{
      id: string;
      plantNameTk: string;
      plantNameLatin: string | null;
      sourceBook: string;
      volume: string | null;
      pageRef: string | null;
      content: string;
      contraindications: string | null;
    }>;
  };
  disclaimer: string;
}

export type WorkType =
  | 'SEDENTARY_OFFICE'
  | 'PHYSICAL_LABOR'
  | 'MIXED'
  | 'NIGHT_SHIFT'
  | 'REMOTE_HOME';

export type DietType =
  | 'BALANCED'
  | 'LOW_SALT_BP'
  | 'LOW_SUGAR'
  | 'PLANT_RICH'
  | 'HIGH_PROTEIN';

export type ActivityLevel = 'LOW' | 'MODERATE' | 'HIGH';

export type FitnessGoal =
  | 'GENERAL_HEALTH'
  | 'CONTROL_BP'
  | 'WEIGHT_BALANCE'
  | 'HEART_ENDURANCE';

export interface LifestyleProfileData {
  profileId?: string;
  workplace: string | null;
  workType: WorkType;
  sleepHours: number;
  bedtime: string;
  wakeTime: string;
  dietType: DietType;
  mealsPerDay: number;
  waterLiters: number;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel;
  fitnessGoal: FitnessGoal;
  dietNotes: string | null;
}

export interface WellnessCalendarEventItem {
  id: string;
  profileId: string;
  category: 'WORKOUT' | 'NUTRITION' | 'WATER' | 'SLEEP' | 'CHECKUP_MONTHLY' | 'CHECKUP_YEARLY';
  titleTk: string;
  descriptionTk: string;
  scheduledAt: ISODateString;
  recurrence: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'ONCE';
  isCompleted: boolean;
  generatedByAi: boolean;
}

export interface DutyDoctorItem {
  doctorId: string;
  phone: string;
  email: string | null;
  specialization: string;
  region: Region;
  regionLabelTk: string;
  roleLabel: string;
  isCurrentlyInShiftWindow: boolean;
}

export interface AppointmentItem {
  id: string;
  department: string;
  appointmentDate: ISODateString;
  timeSlot: string;
  type: 'IN_PERSON' | 'ONLINE';
  status: 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  notes: string | null;
  doctor?: { id: string; specialization: string | null; region: Region };
  facility?: { id: string; name: string; address: string };
}

export interface HealthResponseData {
  service: string;
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  uptimeSeconds: number;
  timestamp: ISODateString;
}

export interface BloodDonationRecord {
  id: string;
  donorUserId: string;
  bloodType: BloodType;
  region: Region;
  lastDonationDate: ISODateString | null;
  isAvailableUrgent: boolean;
  status: 'ACTIVE' | 'PAUSED';
  createdAt: ISODateString;
}

export interface BloodDonorNetworkItem {
  id: string;
  bloodType: BloodType;
  region: Region;
  isAvailableUrgent: boolean;
  status: 'ACTIVE' | 'PAUSED';
  lastDonationDate: ISODateString | null;
  donorDisplayName: string;
  phone: string;
  gpsLat: number | null;
  gpsLng: number | null;
  age: number | null;
  biometricVerified: boolean;
  allergies: string | null;
  chronicDiseases: string | null;
  healthCardStatus: string;
  lastBp: string;
}

export interface BloodCenterItem {
  id: string;
  name: string;
  region: Region;
  address: string;
  phone: string | null;
}

export interface BloodDonationsResponseData {
  myDonation: BloodDonationRecord | null;
  donorNetwork: BloodDonorNetworkItem[];
  bloodCenters: BloodCenterItem[];
}

export interface RegionFacilityItem {
  id: string;
  name: string;
  region: Region;
  address: string;
  gpsLat: number;
  gpsLng: number;
  is24x7: boolean;
  phone: string | null;
  departments?: string[];
  availableMedicines?: string[];
}

export interface RegionNetworkItem {
  region: Region;
  labelTk: string;
  center: GeoPoint;
  hospitals: RegionFacilityItem[];
  pharmacies24x7: RegionFacilityItem[];
  allPharmacies: RegionFacilityItem[];
  brigades: {
    total: number;
    available: number;
    busy: number;
    offline: number;
    items: Array<{
      id: string;
      code: string;
      specialization: string;
      status: string;
      currentLat: number;
      currentLng: number;
    }>;
  };
}

export interface SiteConfigSettings {
  siteTitleTk: string;
  taglineTk: string;
  heroTitleTk: string;
  heroSubtitleTk: string;
  contactPhone: string;
  contactEmail: string;
  emergencyHotline: string;
}

export interface SiteNewsPostItem {
  id: string;
  titleTk: string;
  categoryTk?: string;
  summaryTk?: string;
  contentTk?: string;
  createdAt: ISODateString;
}

export interface SiteConfigResponseData {
  settings: SiteConfigSettings;
  news: SiteNewsPostItem[];
}

export interface EmergencyFamilyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export const SocketEvents = {
  ROOM_JOIN_WATCH: 'room:join-watch',
  CHAT_TYPING_SEND: 'chat:typing-send',
  TELEMETRY_UPDATE: 'telemetry:update',
  SOS_COUNTDOWN_STARTED: 'sos:countdown_started',
  SOS_CANCELLED: 'sos:cancelled',
  SOS_NEW_ALERT: 'sos:new_alert',
  SOS_STATUS_UPDATED: 'sos:status_updated',
  BRIGADE_LOCATION_UPDATE: 'brigade:location_update',
  CHAT_NEW_MESSAGE: 'chat:new_message',
  CHAT_READ: 'chat:read',
  CHAT_TYPING: 'chat:typing',
  REMINDER_DUE: 'reminder:due',
  REMINDER_MISSED_GUARDIAN_ALERT: 'reminder:missed_guardian_alert',
  DOCTOR_NOTIFICATION: 'doctor:notification',
  APPOINTMENT_UPDATED: 'appointment:updated',
  SYSTEM_ERROR: 'system:error',
} as const;
