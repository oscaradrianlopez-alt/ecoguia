import React, {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Mail, MessageCircle, Share2, Smartphone, X} from 'lucide-react';

const SHARE_TITLE = 'EcoGuía — Guía clínica de ecografía general';
const SHARE_TEXT =
  'Explora EcoGuía: guía práctica de transductores, protocolos ecográficos (abdominal, renal, vascular, tiroides, obstétrica, pulmonar, cardíaca y Crítico/Urgencias) e interpretación asistida por IA.';

export const ShareAppButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [nativeFeedback, setNativeFeedback] = useState<string | null>(null);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.origin;
  }, []);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const whatsappHref = useMemo(
    () =>
      `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT}\n${shareUrl}`)}`,
    [shareUrl]
  );

  const mailtoHref = useMemo(
    () =>
      `mailto:?subject=${encodeURIComponent(SHARE_TITLE)}&body=${encodeURIComponent(
        `${SHARE_TEXT}\n\n${shareUrl}`
      )}`,
    [shareUrl]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setNativeFeedback('No se pudo copiar automáticamente. Selecciona y copia el enlace de arriba.');
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    setNativeFeedback(null);
    try {
      await navigator.share({
        title: SHARE_TITLE,
        text: SHARE_TEXT,
        url: shareUrl,
      });
      setOpen(false);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setNativeFeedback('No se pudo abrir el menú de compartir del dispositivo. Usa WhatsApp, correo o copiar enlace.');
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setNativeFeedback(null);
          setOpen(true);
        }}
        className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Share2 className="w-4 h-4 text-cyan-800 shrink-0" />
        Compartir
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="share-dialog-title"
                    className="text-lg font-semibold text-slate-900 tracking-tight"
                  >
                    Compartir EcoGuía
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Envía el enlace a colegas o estudiantes por WhatsApp, correo, AirDrop o cualquier otra aplicación.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar ventana para compartir"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Copy URL Box */}
              <div className="space-y-1.5">
                <label
                  htmlFor="share-url-input"
                  className="block text-xs font-medium text-slate-700"
                >
                  Enlace de la aplicación
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="share-url-input"
                    type="text"
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3.5 py-2 text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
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
              </div>

              {/* Share Channels */}
              <div className="grid gap-2.5">
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-2.5 text-sm font-medium text-cyan-950 hover:bg-cyan-100/70 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Smartphone className="w-4 h-4 text-cyan-800 shrink-0" />
                      AirDrop / Otras apps del dispositivo
                    </span>
                    <Share2 className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                  </button>
                )}

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/50 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                    Compartir por WhatsApp
                  </span>
                  <span className="text-xs text-slate-400">Abrir</span>
                </a>

                <a
                  href={mailtoHref}
                  className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:border-cyan-300 hover:bg-slate-50 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-cyan-800 shrink-0" />
                    Enviar por correo electrónico
                  </span>
                  <span className="text-xs text-slate-400">Abrir</span>
                </a>
              </div>

              {!canNativeShare && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Para usar AirDrop u otras apps nativas, abre EcoGuía desde Safari en iPhone, iPad o Mac.
                </p>
              )}

              {nativeFeedback && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                  {nativeFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
