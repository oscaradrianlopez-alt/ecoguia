import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  where,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../lib/firebase';
import {TRIAL_DURATION_MS} from '../lib/trial';
import type {
  ClinicalStatus,
  EchoParameterMap,
  EchoStudyRecord,
  StudyInterpretation,
  UserProfile,
  UserRole,
} from '../types/echo';

function clampString(value: string, maxLen: number, fallback = ''): string {
  const cleaned = value.trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  role?: UserRole;
}): Promise<{profile: UserProfile; isNewUser: boolean}> {
  const uid = sanitizeId(params.uid);
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        isNewUser: false,
        profile: {
          uid: data.uid,
          displayName: data.displayName,
          email: data.email,
          role: data.role === 'clinician' ? 'clinician' : 'student',
          subscriptionStatus: data.subscriptionStatus === 'active' ? 'active' : 'trial',
          trialEndsAt: data.trialEndsAt || null,
          paypalSubscriptionId: typeof data.paypalSubscriptionId === 'string' ? data.paypalSubscriptionId : undefined,
          subscribedAt: data.subscribedAt || null,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        },
      };
    }

    const userRole: UserRole = params.role === 'clinician' ? 'clinician' : 'student';
    const trialEndsAt = Timestamp.fromMillis(Date.now() + TRIAL_DURATION_MS);
    const payload = {
      uid,
      displayName: clampString(params.displayName, 100, 'Usuario'),
      email: clampString(params.email, 200, 'sin-correo@local'),
      role: userRole,
      subscriptionStatus: 'trial' as const,
      trialEndsAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return {
      isNewUser: true,
      profile: {
        uid: payload.uid,
        displayName: payload.displayName,
        email: payload.email,
        role: userRole,
        subscriptionStatus: 'trial',
        trialEndsAt: trialEndsAt.toDate(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function getUserProfile(uidRaw: string): Promise<UserProfile | null> {
  const uid = sanitizeId(uidRaw);
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: data.uid,
      displayName: data.displayName,
      email: data.email,
      role: data.role === 'clinician' ? 'clinician' : 'student',
      subscriptionStatus: data.subscriptionStatus === 'active' ? 'active' : 'trial',
      trialEndsAt: data.trialEndsAt || null,
      paypalSubscriptionId: typeof data.paypalSubscriptionId === 'string' ? data.paypalSubscriptionId : undefined,
      subscribedAt: data.subscribedAt || null,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function activateUserSubscription(
  uidRaw: string,
  paypalSubscriptionIdRaw: string
): Promise<void> {
  const uid = sanitizeId(uidRaw);
  const cleanedId = paypalSubscriptionIdRaw.trim();
  if (!/^[A-Za-z0-9-]{4,64}$/.test(cleanedId)) {
    throw new Error('Identificador de suscripción de PayPal no válido.');
  }
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    await updateDoc(ref, {
      subscriptionStatus: 'active',
      paypalSubscriptionId: cleanedId,
      subscribedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveEchoStudy(params: {
  ownerId: string;
  patientLabel: string;
  indication: string;
  transducer: string;
  studyDate: string;
  overallStatus: ClinicalStatus;
  conclusion: string;
  parameters: EchoParameterMap;
  interpretation: StudyInterpretation;
  existingStudyId?: string;
}): Promise<string> {
  const uid = sanitizeId(params.ownerId);
  const studyId = params.existingStudyId
    ? sanitizeId(params.existingStudyId)
    : `eco_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const colPath = `users/${uid}/studies`;
  const ref = doc(db, colPath, studyId);

  const boundedParameters: EchoParameterMap = {};
  for (const [k, v] of Object.entries(params.parameters).slice(0, 48)) {
    if (!/^[a-zA-Z0-9_]{1,40}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) {
      boundedParameters[k] = v;
    } else if (typeof v === 'string' && v.trim()) {
      boundedParameters[k] = v.trim().slice(0, 300);
    }
  }

  const boundedInterpretation = {
    overallStatus: params.overallStatus,
    conclusionPrincipal: clampString(params.interpretation.conclusionPrincipal, 1000, 'Sin conclusión'),
    resumenEjecutivo: clampString(params.interpretation.resumenEjecutivo, 1800, ''),
    evaluacionEstructural: clampString(
      params.interpretation.evaluacionEstructural || params.interpretation.funcionSistolica || '',
      1000,
      ''
    ),
    biometriaYMedidas: clampString(
      params.interpretation.biometriaYMedidas || params.interpretation.funcionDiastolica || '',
      1000,
      ''
    ),
    evaluacionDoppler: clampString(
      params.interpretation.evaluacionDoppler || params.interpretation.evaluacionValvular || '',
      1000,
      ''
    ),
    hallazgosAsociados: clampString(
      params.interpretation.hallazgosAsociados || params.interpretation.cavidadesYHemodinamia || '',
      1000,
      ''
    ),
    hallazgosClave: (params.interpretation.hallazgosClave || []).slice(0, 20),
    alertasCriticas: (params.interpretation.alertasCriticas || []).slice(0, 10),
    recomendaciones: (params.interpretation.recomendaciones || []).slice(0, 10),
    limitaciones: clampString(params.interpretation.limitaciones, 1000, ''),
  };

  try {
    await setDoc(ref, {
      ownerId: uid,
      patientLabel: clampString(params.patientLabel, 80, 'Estudio sin etiqueta'),
      indication: clampString(params.indication, 240, 'Evaluación ecocardiográfica general'),
      transducer: clampString(params.transducer, 80, 'Sectorial (Phased Array) 1–5 MHz'),
      studyDate: clampString(params.studyDate, 40, new Date().toISOString().slice(0, 10)),
      overallStatus: params.overallStatus,
      conclusion: clampString(params.conclusion, 1000, 'Sin conclusión'),
      parameters: boundedParameters,
      interpretation: boundedInterpretation,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return studyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${studyId}`);
  }
}

export async function listUserStudies(ownerId: string): Promise<EchoStudyRecord[]> {
  const uid = sanitizeId(ownerId);
  const colPath = `users/${uid}/studies`;

  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        patientLabel: data.patientLabel,
        indication: data.indication,
        transducer: data.transducer,
        studyDate: data.studyDate,
        overallStatus: data.overallStatus as ClinicalStatus,
        conclusion: data.conclusion,
        parameters: (data.parameters || {}) as EchoParameterMap,
        interpretation: data.interpretation as StudyInterpretation,
        createdAt: data.createdAt || null,
        updatedAt: data.updatedAt || null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteUserStudy(ownerId: string, studyId: string): Promise<void> {
  const uid = sanitizeId(ownerId);
  const sid = sanitizeId(studyId);
  const path = `users/${uid}/studies/${sid}`;

  try {
    await deleteDoc(doc(db, 'users', uid, 'studies', sid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type FeedbackCategory = 'opinion' | 'recomendacion' | 'mejora';

export async function submitFeedback(params: {
  authorId: string;
  category: FeedbackCategory;
  message: string;
}): Promise<string> {
  const uid = sanitizeId(params.authorId);
  const cleanedMessage = params.message.trim().slice(0, 1000);
  if (cleanedMessage.length < 5) {
    throw new Error('Escribe al menos 5 caracteres para enviar tu comentario.');
  }
  const feedbackId = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `feedback/${feedbackId}`;
  const ref = doc(db, 'feedback', feedbackId);

  try {
    await setDoc(ref, {
      authorId: uid,
      category: params.category,
      message: cleanedMessage,
      createdAt: serverTimestamp(),
    });
    return feedbackId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
