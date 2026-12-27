export type AppTab = 'transductores' | 'nuevo-estudio' | 'practicar' | 'historial';

export type ClinicalStatus = 'normal' | 'limite' | 'alterado' | 'critico';

export type UserRole = 'clinician' | 'student';

export type SubscriptionStatus = 'trial' | 'active';

export type UltrasoundStudyType =
  | 'abdominal'
  | 'renal'
  | 'vascular'
  | 'tiroides'
  | 'obstetrica'
  | 'pulmonar'
  | 'ecocardiografia'
  | 'musculoesqueletica'
  | 'critico_urgencias';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  subscriptionStatus?: SubscriptionStatus;
  trialEndsAt?: {seconds: number; nanoseconds: number} | Date | string | null;
  paypalSubscriptionId?: string;
  subscribedAt?: {seconds: number; nanoseconds: number} | Date | string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KeyFinding {
  parametro: string;
  valor: string;
  estado: ClinicalStatus;
  interpretacion: string;
}

export interface StudyInterpretation {
  overallStatus: ClinicalStatus;
  conclusionPrincipal: string;
  resumenEjecutivo: string;
  // General ultrasound sections
  evaluacionEstructural?: string;
  biometriaYMedidas?: string;
  evaluacionDoppler?: string;
  hallazgosAsociados?: string;
  // Backwards compatibility with previously saved cardiac studies
  funcionSistolica?: string;
  funcionDiastolica?: string;
  evaluacionValvular?: string;
  cavidadesYHemodinamia?: string;
  hallazgosClave: KeyFinding[];
  alertasCriticas: string[];
  recomendaciones: string[];
  limitaciones: string;
}

export type EchoParameterMap = Record<string, string | number>;

export interface EchoStudyRecord {
  id: string;
  ownerId: string;
  patientLabel: string;
  indication: string;
  transducer: string;
  studyDate: string;
  overallStatus: ClinicalStatus;
  conclusion: string;
  parameters: EchoParameterMap;
  interpretation: StudyInterpretation;
  createdAt?: {seconds: number; nanoseconds: number} | Date | null;
  updatedAt?: {seconds: number; nanoseconds: number} | Date | null;
}

export interface TransducerSpec {
  id: string;
  name: string;
  shortName: string;
  frequency: string;
  beamShape: string;
  footprint: string;
  penetrationDepth: string;
  imageUrl?: string;
  svgVariant: 'phased' | 'pediatric' | 'linear' | 'convex' | 'endocavitary' | 'matrix3d';
  applications: string[];
  applicationKeys: string[];
  strengths: string[];
  limitations: string[];
  presetTip: string;
}

export interface ClinicalQuickSelection {
  id: string;
  scenario: string;
  recommendedId: string;
  secondaryNote: string;
  frequencyChoice: string;
  depthGuide: string;
  keyTip: string;
}

export interface PracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PracticeSection {
  id: string;
  orderLabel: string;
  title: string;
  subtitle: string;
  windowGroup:
    | 'Abdomen y Pelvis'
    | 'Superficial y Vascular'
    | 'Tórax y Corazón'
    | 'Crítico y Urgencias'
    | 'Fundamentos';
  transducer: string;
  markerDirection: string;
  patientPosition: string;
  imageUrl?: string;
  imageCaption?: string;
  secondaryImageUrl?: string;
  secondaryImageCaption?: string;
  svgType?: 'abdominal' | 'renal' | 'pulmonar' | 'vascular' | 'tiroides' | 'obstetrica' | 'doppler';
  objective: string;
  steps: string[];
  structuresVisible: string[];
  measurementsObtained: string[];
  commonPitfalls: string[];
  quiz: PracticeQuestion;
}
