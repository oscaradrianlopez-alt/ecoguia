import React, {useEffect, useRef, useState} from 'react';
import {AlertCircle, Check, CheckCircle2, Copy, CreditCard, Loader2, RefreshCw} from 'lucide-react';

const PAYPAL_CLIENT_ID =
  'BAAZXWWXyGTUNIV9rTkznteaU59noROm3fwmgV4TAwsiCN83aFkKA822j_Nxi6oloJKoIQD0bCn92n9Ptk';
const PAYPAL_PLAN_ID = 'P-66J10892BP369525XNMYWIAY';
const PAYPAL_CONTAINER_ID = 'paypal-button-container-P-66J10892BP369525XNMYWIAY';
const PAYPAL_SDK_URL = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
  PAYPAL_CLIENT_ID
)}&vault=true&intent=subscription`;

interface PayPalButtonsInstance {
  render: (selector: string) => Promise<void>;
  close?: () => Promise<void>;
}

interface PayPalSubscriptionActions {
  subscription: {
    create: (payload: {plan_id: string}) => Promise<string>;
  };
}

interface PayPalApproveData {
  subscriptionID?: string;
}

interface PayPalNamespace {
  Buttons: (config: {
    style: {
      shape: 'rect' | 'pill';
      color: 'gold' | 'blue' | 'silver' | 'white' | 'black';
      layout: 'vertical' | 'horizontal';
      label: 'subscribe' | 'paypal' | 'checkout' | 'buynow' | 'pay';
    };
    createSubscription: (data: unknown, actions: PayPalSubscriptionActions) => Promise<string>;
    onApprove: (data: PayPalApproveData) => void;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

function loadPayPalSdk(): Promise<PayPalNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PayPal SDK solo está disponible en el navegador.'));
  }

  if (window.paypal?.Buttons) {
    return Promise.resolve(window.paypal);
  }

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-ecoguia-paypal-sdk="true"]'
  );
  if (existing) {
    return new Promise((resolve, reject) => {
      if (window.paypal?.Buttons) {
        resolve(window.paypal);
        return;
      }
      const onLoad = () => {
        if (window.paypal?.Buttons) {
          resolve(window.paypal);
        } else {
          reject(new Error('No se pudo inicializar PayPal.'));
        }
      };
      const onError = () => reject(new Error('No se pudo cargar el script de PayPal.'));
      existing.addEventListener('load', onLoad, {once: true});
      existing.addEventListener('error', onError, {once: true});
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PAYPAL_SDK_URL;
    script.async = true;
    script.setAttribute('data-sdk-integration-source', 'button-factory');
    script.setAttribute('data-ecoguia-paypal-sdk', 'true');
    script.onload = () => {
      if (window.paypal?.Buttons) {
        resolve(window.paypal);
      } else {
        reject(new Error('No se pudo inicializar PayPal.'));
      }
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo conectar con PayPal. Verifica tu conexión o bloqueadores.'));
    };
    document.head.appendChild(script);
  });
}

function sanitizeSubscriptionId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return /^[A-Za-z0-9-]{4,64}$/.test(trimmed) ? trimmed : '';
}

interface PayPalSubscriptionCardProps {
  onSubscribed?: (subscriptionId: string) => Promise<void> | void;
  embedded?: boolean;
  isAlreadySubscribed?: boolean;
  activeSubscriptionId?: string;
}

export const PayPalSubscriptionCard: React.FC<PayPalSubscriptionCardProps> = ({
  onSubscribed,
  embedded = false,
  isAlreadySubscribed = false,
  activeSubscriptionId,
}) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(activeSubscriptionId || null);
  const [activationNotice, setActivationNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const buttonsRef = useRef<PayPalButtonsInstance | null>(null);
  const onSubscribedRef = useRef(onSubscribed);
  onSubscribedRef.current = onSubscribed;

  useEffect(() => {
    if (activeSubscriptionId) {
      setSubscriptionId(activeSubscriptionId);
    }
  }, [activeSubscriptionId]);

  useEffect(() => {
    let active = true;
    const container = document.getElementById(PAYPAL_CONTAINER_ID);
    if (container) {
      container.replaceChildren();
    }

    setStatus('loading');
    setErrorMessage(null);

    loadPayPalSdk()
      .then((paypal) => {
        if (!active) return;
        const target = document.getElementById(PAYPAL_CONTAINER_ID);
        if (!target) return;
        target.replaceChildren();

        const instance = paypal.Buttons({
          style: {
            shape: 'pill',
            color: 'black',
            layout: 'vertical',
            label: 'subscribe',
          },
          createSubscription: (_data, actions) =>
            actions.subscription.create({
              plan_id: PAYPAL_PLAN_ID,
            }),
          onApprove: async (data) => {
            if (!active) return;
            const validId = sanitizeSubscriptionId(data?.subscriptionID);
            if (!validId) {
              setErrorMessage(
                'PayPal aprobó el pago, pero no devolvió un identificador válido. Intenta verificar tu cuenta.'
              );
              return;
            }
            setSubscriptionId(validId);
            setErrorMessage(null);
            if (onSubscribedRef.current) {
              try {
                await onSubscribedRef.current(validId);
                if (active) {
                  setActivationNotice('Tu acceso a EcoGuía ha sido activado en tu cuenta.');
                }
              } catch (err) {
                if (active) {
                  setErrorMessage(
                    err instanceof Error
                      ? err.message
                      : 'Se confirmó en PayPal, pero no se pudo guardar en tu cuenta. Verifica tu correo o intenta de nuevo.'
                  );
                }
              }
            }
          },
          onError: () => {
            if (!active) return;
            setErrorMessage(
              'Ocurrió un problema al procesar la suscripción en PayPal. Intenta de nuevo.'
            );
          },
        });

        buttonsRef.current = instance;
        return instance.render(`#${PAYPAL_CONTAINER_ID}`).then(() => {
          if (active) setStatus('ready');
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el botón de suscripción de PayPal.';
        setErrorMessage(msg);
        setStatus('error');
      });

    return () => {
      active = false;
      const closeFn = buttonsRef.current?.close;
      buttonsRef.current = null;
      if (closeFn) {
        closeFn().catch(() => {
          // Ignore teardown errors
        });
      }
    };
  }, [retryCount]);

  const handleCopyId = async () => {
    if (!subscriptionId) return;
    try {
      await navigator.clipboard.writeText(subscriptionId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const widgetContent = (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 space-y-4">
      {(subscriptionId || isAlreadySubscribed) && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">
                {isAlreadySubscribed ? 'Suscripción activa en tu cuenta' : 'Suscripción confirmada en PayPal'}
              </p>
              {activationNotice && (
                <p className="text-xs text-emerald-900 leading-relaxed">{activationNotice}</p>
              )}
              {subscriptionId && (
                <>
                  <p className="text-xs text-emerald-900 leading-relaxed">
                    ID de suscripción como comprobante:
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <code className="text-xs font-mono bg-white border border-emerald-200 rounded px-2 py-1 text-emerald-950 break-all">
                      {subscriptionId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyId}
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {!isAlreadySubscribed && (
        <>
          <p className="text-center text-sm text-slate-700">
            <span className="text-xl font-bold text-slate-900">$50 MXN</span> / mes · 7 días de prueba gratuita
          </p>
          {status === 'loading' && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-600">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-800" />
              <span>Cargando opción de suscripción de PayPal...</span>
            </div>
          )}

          <div
            id={PAYPAL_CONTAINER_ID}
            className={`min-h-[45px] ${status === 'error' ? 'hidden' : 'block'}`}
          />
        </>
      )}

      {errorMessage && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
          {status === 'error' && (
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reintentar
            </button>
          )}
        </div>
      )}

      <p className="text-[11px] text-slate-500 text-center leading-relaxed">
        Los datos de pago se ingresan exclusivamente en PayPal; EcoGuía no almacena tarjetas.
      </p>
    </div>
  );

  if (embedded) {
    return widgetContent;
  }

  return (
    <section
      id="suscripcion"
      aria-labelledby="suscripcion-title"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
    >
      <div className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-800">
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>Suscripción mediante PayPal</span>
          </div>
          <h2
            id="suscripcion-title"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Suscríbete a EcoGuía
          </h2>
          <p className="text-3xl font-bold tracking-tight text-slate-900">
            $50 <span className="text-base font-medium text-slate-600">MXN / mes</span>
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Las cuentas nuevas incluyen 7 días de prueba gratuita. Al terminar ese periodo, la suscripción es de $50 MXN al mes, gestionada de forma segura por PayPal. Cancela cuando quieras desde tu cuenta de PayPal.
          </p>
          <ul className="pt-1 space-y-1.5 text-sm text-slate-700 list-disc list-inside marker:text-cyan-700">
            <li>Pago recurrente administrado en tu cuenta de PayPal (puedes cancelar cuando quieras).</li>
            <li>Activación vinculada a tu cuenta con comprobante de suscripción.</li>
          </ul>
        </div>

        <div className="lg:col-span-5">{widgetContent}</div>
      </div>
    </section>
  );
};
