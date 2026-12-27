import React, {useState} from 'react';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  sendEmailVerification,
} from 'firebase/auth';
import {AlertCircle, ArrowRight, Loader2, Lock, Mail, User as UserIcon} from 'lucide-react';
import {auth, googleProvider} from '../lib/firebase';
import type {UserRole} from '../types/echo';

interface AuthCardProps {
  onSuccess?: (isNewUser: boolean) => void;
  defaultMode?: 'login' | 'register';
}

function normalizeEmailInput(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed.includes('@')) {
    return `${trimmed.replace(/[^a-z0-9._-]/g, '')}@ecoguia.app`;
  }
  return trimmed;
}

function translateAuthError(code: string): string {
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'El acceso con usuario/correo y contraseña aún no está habilitado en Firebase Console (Authentication → Sign-in method → Correo electrónico/contraseña). Mientras tanto, puedes ingresar al instante con "Continuar con Google".';
    case 'auth/email-already-in-use':
      return 'Ese usuario o correo ya está registrado. Cambia a "Iniciar sesión".';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Credenciales incorrectas. Verifica tu usuario/correo y contraseña.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Ingresa un correo electrónico o nombre de usuario válido.';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de acceso con Google antes de completar el inicio de sesión.';
    case 'auth/network-request-failed':
      return 'No hay conexión con el servidor de autenticación. Verifica tu red.';
    default:
      return 'No se pudo completar el acceso. Intenta nuevamente o usa Continuar con Google.';
  }
}

export const AuthCard: React.FC<AuthCardProps> = ({onSuccess, defaultMode = 'register'}) => {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!identifier.trim() || !password) {
      setError('Completa tu usuario/correo y contraseña.');
      return;
    }

    const email = normalizeEmailInput(identifier);
    setLoading(true);
    try {
      let isNewUser = false;
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        isNewUser = true;
        const nameToUse = displayName.trim() || identifier.trim().split('@')[0];
        await updateProfile(cred.user, {displayName: nameToUse});
        sessionStorage.setItem('ecoguia_pending_role', role);
        sessionStorage.setItem('ecoguia_show_trial_welcome', '1');
        if (identifier.includes('@')) {
          try {
            await sendEmailVerification(cred.user);
            setInfo('Cuenta creada. Te enviamos un correo de verificación para habilitar el guardado en la nube.');
          } catch {
            // Non-blocking
          }
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onSuccess?.(isNewUser);
    } catch (err: unknown) {
      const code = (err as {code?: string})?.code || '';
      setError(translateAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isNewUser = Boolean(getAdditionalUserInfo(cred)?.isNewUser);
      if (isNewUser) {
        sessionStorage.setItem('ecoguia_show_trial_welcome', '1');
      }
      onSuccess?.(isNewUser);
    } catch (err: unknown) {
      const code = (err as {code?: string})?.code || '';
      setError(translateAuthError(code));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            {mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {mode === 'register'
              ? 'Incluye 7 días de prueba gratuita. Después se requiere suscripción.'
              : 'Accede para interpretar estudios con IA y guardar tu historial.'}
          </p>
        </div>
      </div>

      {/* Mode segmented switch */}
      <div className="mt-5 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="Modo de acceso">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'register'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Registrarse
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'login'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ya tengo cuenta
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nombre completo o alias
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ej. Dra. Sofía Méndez"
                maxLength={100}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="auth-identifier" className="block text-xs font-medium text-slate-700 mb-1.5">
            Correo electrónico o usuario
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="correo@ejemplo.com"
              maxLength={180}
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1.5">
            Contraseña
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-700/20 focus:border-cyan-700"
            />
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">Perfil de uso</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  role === 'student'
                    ? 'border-cyan-700 bg-cyan-50 text-cyan-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Estudiante / Residente
              </button>
              <button
                type="button"
                onClick={() => setRole('clinician')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  role === 'clinician'
                    ? 'border-cyan-700 bg-cyan-50 text-cyan-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Médico / Especialista
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="rounded-lg bg-cyan-50 border border-cyan-200 p-3 text-xs text-cyan-900 leading-relaxed">
            {info}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-slate-900 text-white text-sm font-medium px-4 py-2.5 hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Procesando...
            </>
          ) : (
            <>
              {mode === 'register' ? 'Crear cuenta e ingresar' : 'Entrar a mi cuenta'}
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <div className="flex-1 h-px bg-slate-200" />
        <span>o accede con</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading || googleLoading}
        className="w-full min-h-[44px] flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium px-4 py-2.5 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        )}
        Continuar con Google
      </button>

      <p className="mt-4 text-[11px] text-slate-500 leading-relaxed text-center">
        Usa etiquetas anonimizadas (sin datos personales de pacientes) al registrar estudios.
      </p>
    </div>
  );
};
