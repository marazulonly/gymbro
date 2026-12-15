import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { db } from '@/firebase';
import { InvitacionRegistro, useStore } from '@/store';
import { Usuario } from '@/types';
import { NeuCard } from '@/components/ui/NeuCard';
import { NeuInput } from '@/components/ui/NeuInput';
import { NeuButton } from '@/components/ui/NeuButton';
import { GymBroWordmarkLogo } from '@/components/GymBroWordmarkLogo';
import { showToast } from '@/components/ui/FeedbackOverlay';

interface InviteRegisterViewProps {
  token: string;
  onExitToApp: () => void;
}

type InviteStatus = 'loading' | 'valid' | 'invalid' | 'expired' | 'used';

function formatRemainingTime(expiraTimestamp: number, now: number): string {
  const diff = expiraTimestamp - now;
  if (diff <= 0) return 'Expirado';
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m restantes`;
  return `${Math.max(1, minutes)}m restantes`;
}

export function InviteRegisterView({ token, onExitToApp }: InviteRegisterViewProps) {
  const {
    accentColor,
    usuarios,
    invitacionesRegistro,
    addUsuario,
    marcarInvitacionUsada,
    login,
  } = useStore();

  const [status, setStatus] = useState<InviteStatus>('loading');
  const [invite, setInvite] = useState<InvitacionRegistro | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const [nombre, setNombre] = useState('');
  const [dni, setDni] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [sexo, setSexo] = useState<'masculino' | 'femenino' | 'otro'>('masculino');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cleanToken = token.trim();

    if (!cleanToken) {
      setInvite(null);
      setStatus('invalid');
      return;
    }

    const evaluateInvite = (found: InvitacionRegistro | null) => {
      if (cancelled) return;
      if (!found || found.revocado) {
        setInvite(null);
        setStatus('invalid');
        return;
      }
      setInvite(found);
      if (found.whatsapp_invitado) {
        setWhatsapp((prev) => (prev.trim() ? prev : found.whatsapp_invitado || ''));
      }
      if (found.usado) {
        setStatus('used');
      } else if (Date.now() > found.expira_timestamp) {
        setStatus('expired');
      } else {
        setStatus('valid');
      }
    };

    const loadInvite = async () => {
      setStatus('loading');
      try {
        const snap = await getDoc(doc(db, 'invitacionesRegistro', cleanToken));
        if (snap.exists()) {
          evaluateInvite({ id: snap.id, ...snap.data() } as InvitacionRegistro);
          return;
        }
        const localFallback =
          useStore
            .getState()
            .invitacionesRegistro.find((i) => i.token === cleanToken || i.id === cleanToken) || null;
        evaluateInvite(localFallback);
      } catch {
        const localFallback =
          invitacionesRegistro.find((i) => i.token === cleanToken || i.id === cleanToken) || null;
        evaluateInvite(localFallback);
      }
    };

    loadInvite();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (status === 'valid' && invite && now > invite.expira_timestamp) {
      setStatus('expired');
    }
  }, [now, status, invite]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite || isSubmitting) return;
    setFormError('');

    const cleanNombre = nombre.trim();
    const cleanDni = dni.trim();
    const cleanWhatsapp = whatsapp.trim();
    const cleanPass = contrasena.trim();

    if (!cleanNombre) {
      setFormError('Ingresa tu nombre completo.');
      return;
    }
    if (cleanDni.length < 6) {
      setFormError('Ingresa un número de DNI / documento válido (mínimo 6 caracteres).');
      return;
    }
    if (!cleanWhatsapp) {
      setFormError('Ingresa tu número de WhatsApp.');
      return;
    }
    if (cleanPass.length < 4) {
      setFormError('Tu contraseña debe tener al menos 4 caracteres.');
      return;
    }
    if (contrasena !== confirmarContrasena) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Re-validate invitation state directly against Firestore to avoid stale/used/expired links
      try {
        const freshSnap = await getDoc(doc(db, 'invitacionesRegistro', invite.id));
        if (!freshSnap.exists()) {
          setStatus('invalid');
          return;
        }
        const freshInvite = { id: freshSnap.id, ...freshSnap.data() } as InvitacionRegistro;
        if (freshInvite.revocado) {
          setStatus('invalid');
          return;
        }
        if (freshInvite.usado) {
          setInvite(freshInvite);
          setStatus('used');
          return;
        }
        if (Date.now() > freshInvite.expira_timestamp) {
          setInvite(freshInvite);
          setStatus('expired');
          return;
        }
      } catch {
        if (Date.now() > invite.expira_timestamp) {
          setStatus('expired');
          return;
        }
      }

      // Check duplicate DNI in local store & Firestore
      let duplicateFound = usuarios.some((u) => u.dni.trim() === cleanDni);
      if (!duplicateFound) {
        try {
          const dniSnap = await getDocs(
            query(collection(db, 'usuarios'), where('dni', '==', cleanDni))
          );
          if (!dniSnap.empty) {
            duplicateFound = true;
          }
        } catch {
          // Proceed with local duplicate check if offline
        }
      }

      if (duplicateFound) {
        const msg = 'Ya existe una cuenta registrada con este DNI. Inicia sesión con tu DNI y contraseña.';
        setFormError(msg);
        showToast(msg, 'warning', 4000);
        return;
      }

      const newAthlete: Usuario = {
        id: `u_${Date.now()}`,
        nombre: cleanNombre,
        dni: cleanDni,
        whatsapp: cleanWhatsapp,
        fecha_nacimiento: fechaNacimiento || '',
        sexo,
        contrasena: cleanPass,
        estado_suscripcion: 'activo',
        rol: 'cliente',
        id_entrenador: invite.id_entrenador,
        creado_por: invite.id_entrenador,
      };

      await addUsuario(newAthlete);
      await marcarInvitacionUsada(invite.id, newAthlete.id, newAthlete.nombre);
      await login(newAthlete.dni, newAthlete.contrasena);

      showToast('¡Cuenta creada! Bienvenido a GymBro', 'success', 3500);
      onExitToApp();
    } catch {
      const msg = 'No se pudo completar el registro. Verifica tu conexión e intenta nuevamente.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-5 px-5 py-8">
      {/* Header / Brand */}
      <div className="flex flex-col items-center gap-2.5">
        <div className="w-20 h-20 rounded-full shadow-neu-flat flex items-center justify-center bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] overflow-hidden p-3">
          <img src="/gymbro.svg" alt="GymBro Logo" className="w-full h-full object-contain" />
        </div>
        <GymBroWordmarkLogo
          className="h-8 w-auto text-[var(--color-text-main)]"
          gymColor="currentColor"
          broColor={accentColor || 'var(--color-accent-blue)'}
        />
        <p className="text-[var(--color-text-muted)] text-xs font-medium text-center">
          Registro de Atleta por Invitación
        </p>
      </div>

      {/* Loading */}
      {status === 'loading' && (
        <NeuCard className="w-full p-8 flex flex-col items-center gap-3 text-center">
          <span className="w-8 h-8 border-3 border-[var(--color-accent-blue)] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-[var(--color-text-main)]">
            Verificando enlace de invitación...
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Un momento mientras validamos la vigencia de tu acceso.
          </p>
        </NeuCard>
      )}

      {/* Invalid / Revoked */}
      {status === 'invalid' && (
        <NeuCard className="w-full p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-bold text-[var(--color-text-main)]">
              Enlace no válido
            </h1>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Este enlace de invitación no existe o fue revocado por el entrenador. Solicita un nuevo enlace para registrarte.
            </p>
          </div>
          <NeuButton
            type="button"
            onClick={onExitToApp}
            className="w-full h-11 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold text-sm flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ir al Inicio de Sesión</span>
          </NeuButton>
        </NeuCard>
      )}

      {/* Expired */}
      {status === 'expired' && (
        <NeuCard className="w-full p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-bold text-[var(--color-text-main)]">
              Enlace expirado
            </h1>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Los enlaces de invitación tienen una duración de 24 horas y este ya caducó. Pídele a{' '}
              <strong className="text-[var(--color-text-main)]">
                {invite?.nombre_entrenador || 'tu entrenador'}
              </strong>{' '}
              que genere un nuevo enlace.
            </p>
          </div>
          <NeuButton
            type="button"
            onClick={onExitToApp}
            className="w-full h-11 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold text-sm flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Ir al Inicio de Sesión</span>
          </NeuButton>
        </NeuCard>
      )}

      {/* Already Used */}
      {status === 'used' && (
        <NeuCard className="w-full p-6 flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-lg font-bold text-[var(--color-text-main)]">
              Este enlace ya fue utilizado
            </h1>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Esta invitación de{' '}
              <strong className="text-[var(--color-text-main)]">
                {invite?.nombre_entrenador || 'tu entrenador'}
              </strong>{' '}
              ya completó su registro. Si ya creaste tu cuenta, inicia sesión con tu DNI y contraseña.
            </p>
          </div>
          <NeuButton
            type="button"
            onClick={onExitToApp}
            className="w-full h-11 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold text-sm flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Iniciar Sesión</span>
          </NeuButton>
        </NeuCard>
      )}

      {/* Valid Registration Form */}
      {status === 'valid' && invite && (
        <NeuCard className="w-full p-5 sm:p-6 flex flex-col gap-4">
          <div className="p-3.5 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-accent-blue)]/30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-accent-blue)]/15 text-[var(--color-accent-blue)] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--color-text-muted)] font-medium">
                  Invitación de entrenador
                </p>
                <p className="text-sm font-bold text-[var(--color-text-main)] truncate">
                  {invite.nombre_entrenador}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--color-accent-blue)]/15 text-[var(--color-accent-blue)] flex items-center gap-1 shrink-0 tabular-nums">
              <Clock className="w-3 h-3" />
              <span>{formatRemainingTime(invite.expira_timestamp, now)}</span>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <NeuInput
              label="Nombre Completo"
              placeholder="Ej. Carlos Mendoza"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              disabled={isSubmitting}
              required
            />

            <NeuInput
              label="DNI / Documento (será tu usuario)"
              placeholder="Ej. 74125896"
              inputMode="numeric"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              disabled={isSubmitting}
              required
            />

            <NeuInput
              label="WhatsApp"
              placeholder="Ej. +51 999 888 777"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              disabled={isSubmitting}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-[var(--color-text-muted)] pl-2">
                  Fecha Nac.
                </label>
                <input
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-3 py-3 text-sm text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-[var(--color-text-muted)] pl-2">
                  Sexo
                </label>
                <select
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value as 'masculino' | 'femenino' | 'otro')}
                  disabled={isSubmitting}
                  className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-3 py-3 text-sm text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all"
                >
                  <option value="masculino">Masculino</option>
                  <option value="femenino">Femenino</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1 w-full">
              <label className="text-sm font-medium text-[var(--color-text-muted)] pl-2">
                Crea tu Contraseña
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Mínimo 4 caracteres"
                  autoComplete="new-password"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  disabled={isSubmitting}
                  required
                  className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] pl-4 pr-12 py-3 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all placeholder:text-[var(--color-text-muted)]/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2 w-9 h-9 rounded-xl flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] active:scale-95 transition-all cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1 w-full">
              <label className="text-sm font-medium text-[var(--color-text-muted)] pl-2">
                Confirmar Contraseña
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Repite tu contraseña"
                autoComplete="new-password"
                value={confirmarContrasena}
                onChange={(e) => setConfirmarContrasena(e.target.value)}
                disabled={isSubmitting}
                required
                className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-4 py-3 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all placeholder:text-[var(--color-text-muted)]/50"
              />
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold text-center">
                {formError}
              </div>
            )}

            <NeuButton
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold mt-1 flex items-center justify-center gap-2 shadow-md hover:opacity-95"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Creando cuenta...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Registrarme como Atleta</span>
                </>
              )}
            </NeuButton>
          </form>

          <button
            type="button"
            onClick={onExitToApp}
            className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] text-center py-1 cursor-pointer transition-colors"
          >
            ¿Ya tienes cuenta? Inicia sesión aquí
          </button>
        </NeuCard>
      )}
    </div>
  );
}
