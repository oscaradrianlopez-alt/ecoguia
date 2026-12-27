import React, {useEffect} from 'react';
import {CalendarClock, Lock, LogOut, X} from 'lucide-react';
import type {TrialAccessState} from '../lib/trial';
import {PayPalSubscriptionCard} from './PayPalSubscriptionCard';

interface TrialWelcomeModalProps {
  open: boolean;
  trialState: TrialAccessState;
  userName: string;
  onClose: () => void;
  onGoToSubscription: () => void;
}

export const TrialWelcomeModal: React.FC<TrialWelcomeModalProps> = ({
  open,
  trialState,
  userName,
  onClose,
  onGoToSubscription,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trial-welcome-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full overflow-hidden">
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-800 shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar aviso"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-cyan-800">
              Cuenta creada · {userName}
            </p>
            <h2
              id="trial-welcome-title"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              Tienes 7 días de prueba gratuita
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Disfruta de acceso completo a EcoGuía durante 7 días: guía de transductores, protocolos de práctica (incluyendo Crítico/Urgencias), interpretación de estudios con IA e historial en la nube.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 space-y-1">
            <p className="font-semibold">Aviso importante al finalizar la prueba</p>
            <p className="text-xs leading-relaxed text-amber-900">
              Tu periodo de prueba termina el <strong className="font-semibold">{trialState.formattedEndDate}</strong>. Posterior a esa fecha no podrás acceder a la aplicación a menos que actives una suscripción mediante PayPal.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onGoToSubscription}
              className="min-h-[42px] inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver suscripción con PayPal
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] inline-flex items-center justify-center rounded-lg bg-cyan-800 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              Entendido, comenzar prueba
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SubscriptionLockScreenProps {
  userEmail: string;
  trialState: TrialAccessState;
  emailVerified: boolean;
  onSubscribed: (subscriptionId: string) => Promise<void>;
  onSignOut: () => void;
  onRefreshVerification?: () => Promise<void>;
}

export const SubscriptionLockScreen: React.FC<SubscriptionLockScreenProps> = ({
  userEmail,
  trialState,
  emailVerified,
  onSubscribed,
  onSignOut,
  onRefreshVerification,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="h-14 md:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          EcoGuía
        </span>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-xl w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-3 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Tu prueba gratuita de 7 días finalizó
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              El acceso a <strong className="text-slate-800">{userEmail}</strong> estuvo disponible hasta el <strong className="text-slate-900">{trialState.formattedEndDate}</strong>. Para volver a ingresar a EcoGuía, activa tu suscripción mediante PayPal.
            </p>
          </div>

          {!emailVerified && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
              <p className="font-medium">
                Verifica tu correo electrónico o inicia sesión con Google para vincular la suscripción a tu cuenta.
              </p>
              {onRefreshVerification && (
                <button
                  type="button"
                  onClick={onRefreshVerification}
                  className="rounded-lg bg-amber-700 text-white px-3 py-1.5 text-xs font-medium hover:bg-amber-800 cursor-pointer"
                >
                  Ya verifiqué mi correo
                </button>
              )}
            </div>
          )}

          <PayPalSubscriptionCard
            embedded
            onSubscribed={onSubscribed}
          />

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Tus estudios guardados permanecen seguros en tu cuenta y volverán a estar disponibles en cuanto actives tu suscripción.
          </p>
        </div>
      </main>
    </div>
  );
};
