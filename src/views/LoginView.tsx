import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import { NeuInput } from '../components/ui/NeuInput';
import { NeuButton } from '../components/ui/NeuButton';
import { NeuCard } from '../components/ui/NeuCard';
import { GymBroWordmarkLogo } from '../components/GymBroWordmarkLogo';
import { Eye, EyeOff, HelpCircle, ChevronDown, Check, ShieldCheck } from 'lucide-react';
import { showToast } from '../components/ui/FeedbackOverlay';

const REMEMBERED_DNI_KEY = 'gymbro_remembered_dni';

export function LoginView() {
  const login = useStore((state) => state.login);
  const accentColor = useStore((state) => state.accentColor);
  const isCloudReady = useStore((state) => state.isCloudReady);

  const [dni, setDni] = useState('');
  const [rememberDni, setRememberDni] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRecoveryHelp, setShowRecoveryHelp] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    try {
      const savedDni = localStorage.getItem(REMEMBERED_DNI_KEY);
      if (savedDni) {
        setDni(savedDni);
        setRememberDni(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const handleRememberToggle = () => {
    const next = !rememberDni;
    setRememberDni(next);
    if (!next) {
      try {
        localStorage.removeItem(REMEMBERED_DNI_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanDni = dni.trim();
    if (!cleanDni || !password) {
      setError('Por favor completa tu DNI y contraseña');
      return;
    }

    setIsLoading(true);
    try {
      const result = await login(cleanDni, password);
      if (!result.success) {
        setError(result.error || 'Credenciales incorrectas');
      } else {
        try {
          if (rememberDni) {
            localStorage.setItem(REMEMBERED_DNI_KEY, cleanDni);
          } else {
            localStorage.removeItem(REMEMBERED_DNI_KEY);
          }
        } catch {
          // Ignore storage errors
        }
        showToast('Sesión iniciada correctamente', 'success', 2500);
      }
    } catch (err: any) {
      setError(err?.message || 'Error al verificar credenciales.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-6 px-5 py-8">
      <div className="flex flex-col items-center gap-3">
        <div className="w-32 h-32 rounded-full shadow-neu-flat flex items-center justify-center bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] overflow-hidden p-4">
          <img src="/gymbro.svg" alt="GymBro Logo" className="w-full h-full object-contain" />
        </div>
        <div className="flex items-center justify-center my-0.5">
          <GymBroWordmarkLogo
            className="h-9 w-auto text-[var(--color-text-main)]"
            gymColor="currentColor"
            broColor={accentColor || 'var(--color-accent-blue)'}
          />
        </div>
        <p className="text-[var(--color-text-muted)] text-sm font-medium text-center">
          Tu plataforma de entrenamiento y progreso real
        </p>
      </div>

      <NeuCard className="w-full p-6">
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <NeuInput
            label="DNI / Documento"
            placeholder="Ingresa tu número de DNI"
            inputMode="numeric"
            autoComplete="username"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            disabled={isLoading}
          />

          <div className="flex flex-col gap-1 w-full">
            <label className="text-sm font-medium text-[var(--color-text-muted)] pl-2">
              Contraseña
            </label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] pl-4 pr-12 py-3 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all placeholder:text-[var(--color-text-muted)]/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLoading}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2 w-9 h-9 rounded-xl flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] active:scale-95 transition-all cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleRememberToggle}
              disabled={isLoading}
              className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer select-none py-1"
            >
              <span
                className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors ${
                  rememberDni
                    ? 'bg-[var(--color-accent-blue)] border-[var(--color-accent-blue)] text-[var(--color-accent-contrast)]'
                    : 'border-[var(--color-text-muted)]/40 bg-[var(--color-surface-inset)]'
                }`}
              >
                {rememberDni && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span>Recordar mi DNI</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRecoveryHelp((prev) => !prev)}
              className="flex items-center gap-1 text-xs font-bold text-[var(--color-accent-blue)] hover:underline cursor-pointer py-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>¿Problemas para ingresar?</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showRecoveryHelp ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {showRecoveryHelp && (
            <div className="p-3.5 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)] flex flex-col gap-1.5 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-[var(--color-text-main)]">
                <ShieldCheck className="w-4 h-4 text-[var(--color-accent-blue)] shrink-0" />
                <span>Recuperación y acceso a tu cuenta</span>
              </div>
              <p>
                Tu usuario es tu <strong>DNI</strong> registrado. Si olvidaste tu contraseña o es tu primer ingreso, solicita a tu <strong>entrenador o administrador</strong> que restablezca tu clave desde su panel de cuentas.
              </p>
              <p className="text-[11px] opacity-80">
                Nota: Por seguridad, GymBro nunca almacena tu contraseña en este dispositivo.
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold text-center">
              {error}
            </div>
          )}

          <NeuButton
            type="submit"
            disabled={isLoading}
            className="w-full h-12 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold mt-1 flex items-center justify-center gap-2 shadow-md hover:opacity-95"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>Verificando en la nube...</span>
              </>
            ) : (
              'Ingresar'
            )}
          </NeuButton>
        </form>
      </NeuCard>

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
          <span
            className={`w-2 h-2 rounded-full ${
              isCloudReady ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span>{isCloudReady ? 'Sincronizado con la nube' : 'Conectando con la base de datos...'}</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--color-text-muted)]">
          <a href="/atleta" className="hover:text-[var(--color-text-main)] hover:underline transition-colors">
            Info Atletas
          </a>
          <span aria-hidden="true">•</span>
          <a href="/couch" className="hover:text-[var(--color-text-main)] hover:underline transition-colors">
            Info Entrenadores
          </a>
        </div>
      </div>
    </div>
  );
}
