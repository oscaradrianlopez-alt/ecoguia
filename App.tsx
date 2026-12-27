import React, {useCallback, useEffect, useState} from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CreditCard,
  FilePlus2,
  History,
  Loader2,
  LogOut,
  MailCheck,
  Radio,
} from 'lucide-react';
import {auth} from './lib/firebase';
import {HERO_CLINICAL_IMAGE} from './data/transducers';
import {
  activateUserSubscription,
  deleteUserStudy,
  ensureUserProfile,
  getUserProfile,
  listUserStudies,
} from './services/studyService';
import {computeTrialAccessState} from './lib/trial';
import type {AppTab, EchoStudyRecord, UserProfile, UserRole} from './types/echo';
import {AuthCard} from './components/AuthCard';
import {TransducersView} from './components/TransducersView';
import {PracticeView} from './components/PracticeView';
import {StudyWorkbench} from './components/StudyWorkbench';
import {HistoryView} from './components/HistoryView';
import {OfflineIndicator, PWAInstallButton} from './components/PWAControls';
import {PayPalSubscriptionCard} from './components/PayPalSubscriptionCard';
import {SubscriptionLockScreen, TrialWelcomeModal} from './components/TrialModals';
import {FooterFeedback} from './components/FooterFeedback';
import {ShareAppButton} from './components/ShareAppButton';

const NAV_ITEMS: {id: AppTab; label: string; shortLabel: string; Icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'transductores', label: 'Transductores', shortLabel: 'Sondas', Icon: Radio},
  {id: 'nuevo-estudio', label: 'Nuevo estudio', shortLabel: 'Estudio', Icon: FilePlus2},
  {id: 'practicar', label: 'Practicar', shortLabel: 'Practicar', Icon: BookOpen},
  {id: 'historial', label: 'Historial', shortLabel: 'Historial', Icon: History},
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [showTrialWelcome, setShowTrialWelcome] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('transductores');

  const [studies, setStudies] = useState<EchoStudyRecord[]>([]);
  const [studiesLoading, setStudiesLoading] = useState(false);
  const [studiesError, setStudiesError] = useState<string | null>(null);

  const [preferredTransducer, setPreferredTransducer] = useState<string | undefined>(undefined);
  const [editingStudy, setEditingStudy] = useState<EchoStudyRecord | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  const loadStudies = useCallback(async (uid: string) => {
    setStudiesLoading(true);
    setStudiesError(null);
    try {
      const items = await listUserStudies(uid);
      setStudies(items);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      try {
        const parsed = JSON.parse(raw);
        setStudiesError(parsed.error || 'No se pudo cargar tu historial.');
      } catch {
        setStudiesError('No se pudo cargar tu historial de estudios.');
      }
    } finally {
      setStudiesLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        setProfileReady(false);
        const pendingRole = sessionStorage.getItem('ecoguia_pending_role') as UserRole | null;
        const pendingWelcome = sessionStorage.getItem('ecoguia_show_trial_welcome') === '1';

        let loadedProfile: UserProfile | null = null;
        let isNewAccount = pendingWelcome;

        if (firebaseUser.emailVerified) {
          try {
            const res = await ensureUserProfile({
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Usuario',
              email: firebaseUser.email || 'sin-correo@ecoguia.app',
              role: pendingRole === 'clinician' ? 'clinician' : 'student',
            });
            loadedProfile = res.profile;
            if (res.isNewUser) {
              isNewAccount = true;
            }
            sessionStorage.removeItem('ecoguia_pending_role');
          } catch {
            // Surface gracefully when saving/reading
          }
        } else {
          try {
            loadedProfile = await getUserProfile(firebaseUser.uid);
          } catch {
            // Profile doc may not exist until email verification
          }
        }

        setUserProfile(loadedProfile);
        setProfileReady(true);

        if (isNewAccount) {
          sessionStorage.removeItem('ecoguia_show_trial_welcome');
          setShowTrialWelcome(true);
        }

        await loadStudies(firebaseUser.uid);
      } else {
        setUserProfile(null);
        setProfileReady(true);
        setShowTrialWelcome(false);
        setStudies([]);
        setEditingStudy(null);
      }
    });
    return unsubscribe;
  }, [loadStudies]);

  const scrollToAuth = () => {
    setActiveTab('transductores');
    setTimeout(() => {
      document.getElementById('acceso-cuenta')?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 60);
  };

  const scrollToSubscription = () => {
    setActiveTab('transductores');
    setTimeout(() => {
      document.getElementById('suscripcion')?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 60);
  };

  const handleNavClick = (tab: AppTab) => {
    if (!user && (tab === 'nuevo-estudio' || tab === 'historial')) {
      setLoginNotice(
        tab === 'nuevo-estudio'
          ? 'Inicia sesión o crea tu cuenta gratuita para registrar un estudio e interpretarlo con IA. Incluye 7 días de prueba.'
          : 'Inicia sesión para ver tu historial de estudios guardados.'
      );
      scrollToAuth();
      return;
    }
    setLoginNotice(null);
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleStartStudy = (transducerName?: string) => {
    if (!user) {
      setLoginNotice('Inicia sesión o crea tu cuenta gratuita para registrar un estudio e interpretarlo con IA. Incluye 7 días de prueba.');
      scrollToAuth();
      return;
    }
    setPreferredTransducer(transducerName);
    setEditingStudy(null);
    setActiveTab('nuevo-estudio');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('transductores');
    setUserProfile(null);
    setShowTrialWelcome(false);
    setStudies([]);
    setEditingStudy(null);
  };

  const handleStudySaved = async () => {
    if (user) {
      await loadStudies(user.uid);
    }
  };

  const handleDeleteStudy = async (studyId: string) => {
    if (!user) return;
    await deleteUserStudy(user.uid, studyId);
    setStudies((prev) => prev.filter((s) => s.id !== studyId));
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setVerificationMsg(null);
    try {
      await sendEmailVerification(user);
      setVerificationMsg('Correo de verificación reenviado. Revisa tu bandeja de entrada.');
    } catch {
      setVerificationMsg('No se pudo reenviar en este momento. Intenta en unos minutos.');
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    await user.reload();
    if (auth.currentUser?.emailVerified) {
      setUser({...auth.currentUser} as User);
      const res = await ensureUserProfile({
        uid: auth.currentUser.uid,
        displayName: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'Usuario',
        email: auth.currentUser.email || 'sin-correo@ecoguia.app',
      });
      setUserProfile(res.profile);
      await loadStudies(auth.currentUser.uid);
      setVerificationMsg(null);
    } else {
      setVerificationMsg('Tu correo aún no aparece verificado. Abre el enlace recibido e intenta de nuevo.');
    }
  };

  const handleSubscribed = async (paypalSubscriptionId: string) => {
    if (!user) return;
    if (!user.emailVerified) {
      throw new Error(
        'Primero verifica tu correo electrónico o inicia sesión con Google para vincular la suscripción a tu cuenta.'
      );
    }
    const ensured = await ensureUserProfile({
      uid: user.uid,
      displayName: user.displayName || user.email?.split('@')[0] || 'Usuario',
      email: user.email || 'sin-correo@ecoguia.app',
    });
    await activateUserSubscription(user.uid, paypalSubscriptionId);
    setUserProfile({
      ...ensured.profile,
      subscriptionStatus: 'active',
      paypalSubscriptionId,
      subscribedAt: new Date(),
    });
  };

  const trialState = user ? computeTrialAccessState(user, userProfile) : null;

  if (!authReady || (user && !profileReady)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-cyan-800" />
          <span>Cargando EcoGuía...</span>
        </div>
      </div>
    );
  }

  // Enforce lockout after the 7-day trial expires unless subscribed
  if (user && trialState?.isExpired) {
    return (
      <SubscriptionLockScreen
        userEmail={user.email || user.displayName || 'tu cuenta'}
        trialState={trialState}
        emailVerified={user.emailVerified}
        onSubscribed={handleSubscribed}
        onSignOut={handleSignOut}
        onRefreshVerification={handleRefreshVerification}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNavClick('transductores')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          EcoGuía
        </button>

        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          aria-label="Navegación principal"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-slate-900 border-cyan-800'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          ) : (
            <button
              type="button"
              onClick={scrollToAuth}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Iniciar sesión
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-10 space-y-12">
        {loginNotice && !user && (
          <div role="status" className="bg-cyan-50 border border-cyan-200 rounded-xl p-4 flex items-start justify-between gap-4">
            <p className="text-sm text-cyan-950">{loginNotice}</p>
            <button type="button" onClick={() => setLoginNotice(null)} className="text-xs font-medium text-cyan-800 hover:text-cyan-950 shrink-0 cursor-pointer">Entendido</button>
          </div>
        )}
        {/* Email verification alert (only when signed in with unverified email) */}
        {user && !user.emailVerified && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-sm text-amber-950">
              <MailCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Verifica tu correo para guardar estudios en la nube.</p>
                {verificationMsg && (
                  <p className="text-xs text-amber-900 mt-0.5">{verificationMsg}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResendVerification}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Reenviar
              </button>
              <button
                type="button"
                onClick={handleRefreshVerification}
                className="rounded-lg bg-amber-700 text-white px-3 py-1.5 text-xs font-medium hover:bg-amber-800 cursor-pointer"
              >
                Ya verifiqué
              </button>
            </div>
          </div>
        )}

        {/* Authenticated Quick Workspace Banner on Transductores Home */}
        {user && activeTab === 'transductores' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs text-slate-500">
                Sesión iniciada · <span className="text-slate-700 font-medium">{user.displayName || user.email}</span>
                {trialState?.isSubscribed ? (
                  <span className="text-emerald-700 font-medium"> · Suscripción activa</span>
                ) : trialState?.isTrialActive ? (
                  <span className="text-cyan-800 font-medium">
                    {' '}
                    · Prueba gratuita ({trialState.daysRemaining}{' '}
                    {trialState.daysRemaining === 1 ? 'día restante' : 'días restantes'}, vence el{' '}
                    {trialState.formattedEndDate})
                  </span>
                ) : null}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                ¿Qué deseas hacer hoy?
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Registra un estudio (abdominal, renal, vascular, tiroides, obstétrico, pulmonar, MSK o cardíaco) para interpretarlo con IA, practica protocolos paso a paso o revisa tu historial ({studies.length}{' '}
                {studies.length === 1 ? 'estudio guardado' : 'estudios guardados'}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleStartStudy()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-cyan-800 text-white text-sm font-semibold px-5 py-2.5 hover:bg-cyan-900 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FilePlus2 className="w-4 h-4" />
                Hacer nuevo estudio
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('practicar')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                Practicar
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('historial')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <History className="w-4 h-4" />
                Historial
              </button>
              <button
                type="button"
                onClick={scrollToSubscription}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CreditCard className="w-4 h-4" />
                Suscripción
              </button>
              <ShareAppButton />
              <PWAInstallButton />
            </div>
          </section>
        )}

        {/* Unauthenticated Initial Landing Hero + Registration/Login Form */}
        {!user && activeTab === 'transductores' && (
          <section className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-cyan-800">
                  Guía clínica e interpretación asistida por IA
                </p>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] [text-wrap:balance]">
                  Domina el uso práctico de la ecografía clínica
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Aprende a seleccionar cada transductor, practica estudios abdominales, renales, vasculares, tiroideos, obstétricos, pulmonares y cardíacos, y obtén interpretaciones asistidas por IA.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavClick('practicar')}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-cyan-800 text-white text-sm font-semibold px-5 py-2.5 hover:bg-cyan-900 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Explorar guía práctica
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <ShareAppButton />
                  <PWAInstallButton />
                </div>
              </div>

              <figure className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/9]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_CLINICAL_IMAGE}
                    alt="Especialista realizando un estudio de ultrasonido diagnóstico con equipo de ecografía"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2 p-8 text-center">
                    <Activity className="w-8 h-8 text-sky-400" />
                    <span className="text-sm font-medium">Ecografía clínica diagnóstica</span>
                  </div>
                )}
              </figure>
            </div>

            <div id="acceso-cuenta" className="lg:col-span-5 flex flex-col justify-center">
              <AuthCard
                defaultMode="register"
                onSuccess={(isNewUser) => {
                  setActiveTab('transductores');
                  if (isNewUser) {
                    setShowTrialWelcome(true);
                  }
                }}
              />
            </div>
          </section>
        )}

        {/* Active View Content */}
        {activeTab === 'transductores' && (
          <>
            <TransducersView
              compactHeader={Boolean(user)}
              onStartStudy={user ? handleStartStudy : undefined}
              onGoToPractice={() => handleNavClick('practicar')}
            />
            <PayPalSubscriptionCard
              onSubscribed={user ? handleSubscribed : undefined}
              isAlreadySubscribed={Boolean(trialState?.isSubscribed)}
              activeSubscriptionId={trialState?.paypalSubscriptionId}
            />
          </>
        )}

        {activeTab === 'practicar' && <PracticeView />}

        {activeTab === 'nuevo-estudio' && user && (
          <StudyWorkbench
            key={editingStudy?.id || `new-${preferredTransducer || 'default'}`}
            user={user}
            initialTransducer={preferredTransducer}
            editingStudy={editingStudy}
            onStudySaved={handleStudySaved}
            onClearEditing={() => setEditingStudy(null)}
          />
        )}

        {activeTab === 'historial' && user && (
          <div className="space-y-4">
            {studiesError && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
                {studiesError}
              </div>
            )}
            <HistoryView
              studies={studies}
              loading={studiesLoading}
              onDelete={handleDeleteStudy}
              onCreateNew={() => handleStartStudy()}
              onOpenStudy={(study) => {
                setEditingStudy(study);
                setActiveTab('nuevo-estudio');
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
            />
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-6 space-y-5 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold text-slate-700">EcoGuía, un desarrollo de CatalepsIA</p>
              <p>
                Basado en guías clínicas estándar (ACR, SRU, TI-RADS, ISUOG, eFAST y ASE/EACVI). Uso educativo y de apoyo; no sustituye la valoración médica ni el informe de un especialista.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={scrollToSubscription}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Suscripción
              </button>
              <PWAInstallButton />
            </div>
          </div>

          <FooterFeedback user={user} onRequestSignIn={scrollToAuth} />
        </div>
      </footer>

      {/* Mobile Bottom Tab Navigation (thumb-friendly, compact <= 15% viewport height) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-16 pb-safe"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
                isActive ? 'text-cyan-800' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className={`text-[10px] tracking-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />

      {user && trialState && (
        <TrialWelcomeModal
          open={showTrialWelcome}
          trialState={trialState}
          userName={user.displayName || user.email || 'Usuario'}
          onClose={() => setShowTrialWelcome(false)}
          onGoToSubscription={() => {
            setShowTrialWelcome(false);
            scrollToSubscription();
          }}
        />
      )}
    </div>
  );
}
