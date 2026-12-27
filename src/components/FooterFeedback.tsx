import React, {useState} from 'react';
import type {User} from 'firebase/auth';
import {AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Loader2, MessageSquare, Send} from 'lucide-react';
import {submitFeedback, type FeedbackCategory} from '../services/studyService';

interface FooterFeedbackProps {
  user: User | null;
  onRequestSignIn: () => void;
}

const CATEGORIES: {id: FeedbackCategory; label: string}[] = [
  {id: 'opinion', label: 'Opinión'},
  {id: 'recomendacion', label: 'Recomendación'},
  {id: 'mejora', label: 'Error / Mejora'},
];

export const FooterFeedback: React.FC<FooterFeedbackProps> = ({user, onRequestSignIn}) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('recomendacion');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);

    if (!user) {
      setError('Inicia sesión para enviar tu opinión o recomendación.');
      return;
    }

    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError('Escribe al menos 5 caracteres antes de enviar.');
      return;
    }

    setSending(true);
    try {
      await submitFeedback({
        authorId: user.uid,
        category,
        message: trimmed,
      });
      setMessage('');
      setSent(true);
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      try {
        const parsed = JSON.parse(raw);
        setError(parsed.error || 'No se pudo enviar tu comentario. Intenta nuevamente.');
      } catch {
        setError(raw || 'No se pudo enviar tu comentario. Intenta nuevamente.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            setSent(false);
            setError(null);
          }}
          aria-expanded={open}
          aria-controls="footer-feedback-panel"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-cyan-700 hover:text-cyan-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5 text-cyan-800 shrink-0" />
          Opiniones/Recomendaciones
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>
      </div>

      {open && (
        <form
          id="footer-feedback-panel"
          onSubmit={handleSubmit}
          className="w-full max-w-2xl rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-800">
              Comparte tu opinión o recomendación sobre EcoGuía
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === item.id
                      ? 'border-cyan-800 bg-cyan-800 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="feedback-message"
            rows={4}
            maxLength={1000}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (sent) setSent(false);
            }}
            placeholder="Escribe aquí tus comentarios, sugerencias de nuevos protocolos o mejoras..."
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              No incluyas datos personales de pacientes ·{' '}
              <span className="font-mono tabular-nums">{message.length}/1000</span>
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {!user && (
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Iniciar sesión
                </button>
              )}
              <button
                type="submit"
                disabled={sending || !user || message.trim().length < 5}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-cyan-900 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Enviar
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {sent && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>¡Gracias! Tu opinión/recomendación fue guardada correctamente.</span>
            </div>
          )}
        </form>
      )}
    </div>
  );
};
