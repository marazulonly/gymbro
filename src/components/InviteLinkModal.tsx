import React, { useState, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Link2,
  Copy,
  Check,
  Clock,
  Trash2,
  Plus,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Phone,
} from "lucide-react";
import { useStore } from "@/store";
import { InvitacionRegistro, Usuario } from "@/types";
import { NeuButton } from "@/components/ui/NeuButton";
import { showToast, requestConfirm } from "@/components/ui/FeedbackOverlay";

interface InviteLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainer: Usuario | null;
}

function buildInviteUrl(token: string): string {
  if (typeof window === "undefined") return `/registro?token=${encodeURIComponent(token)}`;
  return `${window.location.origin}/registro?token=${encodeURIComponent(token)}`;
}

function formatRemainingTime(expiraTimestamp: number, now: number): string {
  const diff = expiraTimestamp - now;
  if (diff <= 0) return "Expirado";
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m restantes`;
  return `${Math.max(1, minutes)}m restantes`;
}

function parseValidWhatsapp(raw: string): {
  valid: boolean;
  digits: string;
  waDigits: string;
  display: string;
} {
  const trimmed = raw.trim();
  if (!trimmed || !/^\+?[\d\s()-]+$/.test(trimmed)) {
    return { valid: false, digits: "", waDigits: "", display: trimmed };
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15 || /^(\d)\1+$/.test(digits)) {
    return { valid: false, digits, waDigits: "", display: trimmed };
  }
  const waDigits = digits.length === 9 ? `51${digits}` : digits;
  return { valid: true, digits, waDigits, display: trimmed };
}

function buildWhatsappInviteUrl(
  whatsappRaw: string | undefined,
  inviteUrl: string,
  trainerName: string
): string {
  const parsed = whatsappRaw ? parseValidWhatsapp(whatsappRaw) : null;
  const msg = `¡Hola! Soy ${trainerName} y te invito a registrarte en GymBro como mi atleta usando este enlace (válido por 24 horas): ${inviteUrl}`;
  if (parsed?.valid && parsed.waDigits) {
    return `https://wa.me/${parsed.waDigits}?text=${encodeURIComponent(msg)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function InviteLinkModal({ isOpen, onClose, trainer }: InviteLinkModalProps) {
  const {
    invitacionesRegistro,
    crearInvitacionRegistro,
    revocarInvitacionRegistro,
  } = useStore();

  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappError, setWhatsappError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [highlightedInviteId, setHighlightedInviteId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    setWhatsappError("");
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const parsedInput = useMemo(() => parseValidWhatsapp(whatsappInput), [whatsappInput]);

  const myInvites = useMemo(() => {
    if (!trainer) return [];
    return invitacionesRegistro
      .filter((inv) => inv.id_entrenador === trainer.id && !inv.revocado)
      .sort((a, b) => (b.creado_timestamp || 0) - (a.creado_timestamp || 0));
  }, [invitacionesRegistro, trainer]);

  const activeInvites = useMemo(
    () => myInvites.filter((inv) => !inv.usado && inv.expira_timestamp > now),
    [myInvites, now]
  );

  const featuredInvite: InvitacionRegistro | null = useMemo(() => {
    if (highlightedInviteId) {
      const found = myInvites.find((i) => i.id === highlightedInviteId);
      if (found && !found.usado && found.expira_timestamp > now) return found;
    }
    return activeInvites[0] || null;
  }, [highlightedInviteId, myInvites, activeInvites, now]);

  const handleCopy = async (inv: InvitacionRegistro) => {
    const url = buildInviteUrl(inv.token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(inv.id);
      showToast("Link copiado al portapapeles (válido por 24 horas)", "success");
      setTimeout(() => setCopiedId((prev) => (prev === inv.id ? null : prev)), 2500);
    } catch {
      showToast("No se pudo copiar automáticamente; selecciona el link manualmente.", "info");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainer || isCreating) return;

    const check = parseValidWhatsapp(whatsappInput);
    if (!check.valid) {
      const errMsg = "Ingresa un número de WhatsApp válido (9 a 15 dígitos, ej. 999888777 o +51 999 888 777).";
      setWhatsappError(errMsg);
      showToast("Ingresa un número de WhatsApp válido", "warning");
      inputRef.current?.focus();
      return;
    }

    setWhatsappError("");
    setIsCreating(true);
    try {
      const created = await crearInvitacionRegistro(trainer, check.display);
      setHighlightedInviteId(created.id);
      setWhatsappInput("");
      const url = buildInviteUrl(created.token);
      try {
        await navigator.clipboard.writeText(url);
        setCopiedId(created.id);
        showToast("Link creado y copiado. Ya puedes enviarlo por WhatsApp.", "success");
        setTimeout(() => setCopiedId((prev) => (prev === created.id ? null : prev)), 2500);
      } catch {
        showToast("Link creado. Pulsa el botón de WhatsApp para enviarlo.", "success");
      }
    } catch {
      showToast("No se pudo generar el link. Intenta nuevamente.", "error");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevoke = async (inv: InvitacionRegistro) => {
    const confirmed = await requestConfirm({
      title: "Eliminar enlace de invitación",
      message: inv.usado
        ? `¿Deseas quitar este registro usado por ${inv.usado_por_nombre || "el atleta"} de tu lista?`
        : "¿Deseas revocar este enlace? El atleta ya no podrá usarlo para registrarse.",
      confirmText: "Sí, eliminar",
      cancelText: "Cancelar",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      await revocarInvitacionRegistro(inv.id);
      if (highlightedInviteId === inv.id) setHighlightedInviteId(null);
      showToast("Enlace eliminado", "info");
    } catch {
      showToast("No se pudo eliminar el enlace", "error");
    }
  };

  if (!isOpen || !trainer) return null;

  const featuredUrl = featuredInvite ? buildInviteUrl(featuredInvite.token) : "";
  const whatsappShareUrl = featuredInvite
    ? buildWhatsappInviteUrl(featuredInvite.whatsapp_invitado, featuredUrl, trainer.nombre || "tu entrenador")
    : "";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 12 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-[var(--color-bg-base)] text-[var(--color-text-main)] rounded-3xl border border-[var(--color-border-subtle)] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] my-auto"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[var(--color-border-subtle)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl shadow-neu-pressed flex items-center justify-center text-[var(--color-accent-blue)] shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-main)] truncate">
                  Invitar Atleta (24 hrs)
                </h2>
                <p className="text-xs text-[var(--color-text-muted)] truncate">
                  Ingresa el WhatsApp del atleta para crear y enviar su enlace
                </p>
              </div>
            </div>

            <NeuButton
              variant="circle"
              className="w-9 h-9 shadow-neu-flat shrink-0"
              onClick={onClose}
              aria-label="Cerrar modal de invitación"
            >
              <X className="w-4 h-4 text-[var(--color-text-muted)]" />
            </NeuButton>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-4 flex-1">
            {/* WhatsApp Number + Create Link Form */}
            <form onSubmit={handleCreate} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-1">
                  <label
                    htmlFor="invite-whatsapp-input"
                    className="text-xs font-bold text-[var(--color-text-muted)]"
                  >
                    WhatsApp del atleta *
                  </label>
                  {whatsappInput.trim().length > 0 && (
                    <span
                      className={`text-[11px] font-bold ${
                        parsedInput.valid ? "text-emerald-500" : "text-amber-500"
                      }`}
                    >
                      {parsedInput.valid ? "✓ Número válido" : "Ingresa 9 a 15 dígitos"}
                    </span>
                  )}
                </div>

                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3.5 pointer-events-none" />
                  <input
                    ref={inputRef}
                    id="invite-whatsapp-input"
                    type="tel"
                    inputMode="tel"
                    value={whatsappInput}
                    onChange={(e) => {
                      setWhatsappInput(e.target.value);
                      if (whatsappError) setWhatsappError("");
                    }}
                    placeholder="Ej: 999888777 o +51 999 888 777"
                    disabled={isCreating}
                    className={`w-full rounded-2xl bg-[var(--color-surface-inset)] border pl-10 pr-4 py-3 text-sm text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30 transition-all placeholder:text-[var(--color-text-muted)]/50 ${
                      whatsappError ? "border-rose-500" : "border-[var(--color-border-subtle)]"
                    }`}
                  />
                </div>

                {whatsappError && (
                  <p className="text-xs font-semibold text-rose-500 px-1">{whatsappError}</p>
                )}
              </div>

              <NeuButton
                type="submit"
                disabled={isCreating}
                className="w-full h-12 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold text-sm flex items-center justify-center gap-2 shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {isCreating
                    ? "Generando enlace..."
                    : "Crear Link de Invitación (24 hrs)"}
                </span>
              </NeuButton>
            </form>

            {/* Highlighted Active Link Card */}
            {featuredInvite && (
              <div className="p-4 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-accent-blue)]/35 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[var(--color-accent-blue)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Enlace Activo • {formatRemainingTime(featuredInvite.expira_timestamp, now)}</span>
                  </span>
                  {featuredInvite.whatsapp_invitado ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      <span>{featuredInvite.whatsapp_invitado}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                      Caduca {new Date(featuredInvite.expira_timestamp).toLocaleString([], {
                        day: "2-digit",
                        month: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={featuredUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] text-xs font-mono text-[var(--color-text-main)] outline-none select-all"
                  />
                  <NeuButton
                    type="button"
                    onClick={() => handleCopy(featuredInvite)}
                    className="px-3 py-2 text-xs font-bold text-[var(--color-accent-blue)] flex items-center gap-1.5 shrink-0 shadow-neu-flat"
                  >
                    {copiedId === featuredInvite.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </NeuButton>
                </div>

                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {featuredInvite.whatsapp_invitado
                      ? `Enviar por WhatsApp a ${featuredInvite.whatsapp_invitado}`
                      : "Enviar mensaje por WhatsApp"}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <p className="text-[11px] text-[var(--color-text-muted)] leading-snug text-center">
                  El enlace caduca en 24 horas. Al registrarse, el atleta quedará vinculado a tu panel.
                </p>
              </div>
            )}

            {/* Recent / Active Links History */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Enlaces Generados ({myInvites.length})
                </span>
                {activeInvites.length > 0 && (
                  <span className="text-[11px] font-bold text-emerald-500 tabular-nums">
                    {activeInvites.length} {activeInvites.length === 1 ? "vigente" : "vigentes"}
                  </span>
                )}
              </div>

              {myInvites.length === 0 ? (
                <div className="p-5 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] text-center flex flex-col items-center gap-1.5">
                  <Link2 className="w-6 h-6 text-[var(--color-text-muted)] opacity-60" />
                  <p className="text-xs font-bold text-[var(--color-text-main)]">
                    Aún no has creado links de invitación
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    Ingresa el WhatsApp de tu atleta arriba y pulsa crear para enviarlo.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                  {myInvites.map((inv) => {
                    const isExpired = inv.expira_timestamp <= now;
                    const isUsed = inv.usado;
                    const isActive = !isUsed && !isExpired;
                    const itemUrl = buildInviteUrl(inv.token);
                    const itemWaUrl = buildWhatsappInviteUrl(
                      inv.whatsapp_invitado,
                      itemUrl,
                      trainer.nombre || "tu entrenador"
                    );

                    return (
                      <div
                        key={inv.id}
                        className="p-3 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] shadow-neu-flat flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isUsed ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Registrado: {inv.usado_por_nombre || "Atleta"}</span>
                              </span>
                            ) : isExpired ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                <span>Expirado (24h)</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-accent-blue)]/15 text-[var(--color-accent-blue)] flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" />
                                <span>{formatRemainingTime(inv.expira_timestamp, now)}</span>
                              </span>
                            )}
                            {inv.whatsapp_invitado && (
                              <span className="text-[11px] font-semibold text-[var(--color-text-main)] truncate">
                                • {inv.whatsapp_invitado}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--color-text-muted)] mt-1 truncate font-mono">
                            .../{inv.token}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isActive && (
                            <>
                              <a
                                href={itemWaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                title="Enviar invitación por WhatsApp"
                                aria-label="Enviar invitación por WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  setHighlightedInviteId(inv.id);
                                  handleCopy(inv);
                                }}
                                className="p-2 rounded-xl text-[var(--color-accent-blue)] hover:bg-[var(--color-accent-blue)]/10 transition-colors cursor-pointer"
                                title="Copiar link"
                                aria-label="Copiar link de invitación"
                              >
                                {copiedId === inv.id ? (
                                  <Check className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRevoke(inv)}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title={isActive ? "Revocar enlace" : "Eliminar registro"}
                            aria-label="Eliminar enlace"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
