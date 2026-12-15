import React, { useState, useEffect, useRef } from "react";
import { useStore } from "@/store";
import { NeuCard } from "./ui/NeuCard";
import { NeuInput } from "./ui/NeuInput";
import { NeuButton } from "./ui/NeuButton";
import { X, Sun, Moon, Palette, Check, Sparkles, Layers, Image as ImageIcon, Upload, Trash2, CheckSquare, Square, Zap, User as UserIcon, Eye, EyeOff, UserCog } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { UIStyle, Role } from "@/types";
import { requestConfirm, showToast } from "./ui/FeedbackOverlay";

const ACCENT_PRESETS = [
  { name: "Lima Neón", value: "#CCFF00" },
  { name: "Azul Clásico", value: "#4D7CFE" },
  { name: "Morado Eléctrico", value: "#8B5CF6" },
  { name: "Verde Esmeralda", value: "#10B981" },
  { name: "Rosa Vibrante", value: "#F43F5E" },
  { name: "Fucsia Neón", value: "#EC4899" },
  { name: "Naranja Atardecer", value: "#F97316" },
  { name: "Ámbar Dorado", value: "#F59E0B" },
  { name: "Cyan Océano", value: "#06B6D4" },
  { name: "Índigo Real", value: "#6366F1" },
  { name: "Rojo Pasión", value: "#EF4444" },
];

export function ProfileModal({ isOpen, onClose, userId }: { isOpen: boolean; onClose: () => void; userId?: string }) {
  const { 
    currentUser, 
    usuarios, 
    updateUsuario, 
    deleteUsuario,
    assignAthleteToTrainer,
    themeMode, 
    setThemeMode,
    accentColor,
    setAccentColor,
    uiStyle,
    setUIStyle
  } = useStore();
  
  const targetUser = userId ? usuarios.find(u => u.id === userId) : currentUser;
  const isEditingOther = !!userId && userId !== currentUser?.id;
  
  const [nombre, setNombre] = useState('');
  const [dni, setDni] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [fecha, setFecha] = useState('');
  const [sexo, setSexo] = useState<'masculino' | 'femenino' | 'otro'>('masculino');
  const [contrasena, setContrasena] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rol, setRol] = useState<Role>('cliente');
  const [id_entrenador, setIdEntrenador] = useState('');
  const [estado_suscripcion, setEstadoSuscripcion] = useState<'activo' | 'inactivo'>('activo');
  const [targetUIStyle, setTargetUIStyle] = useState<UIStyle>('neumorfico');
  const [permisoCambiarLogo, setPermisoCambiarLogo] = useState(false);
  const [logoPersonalizadoUrl, setLogoPersonalizadoUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [mainTab, setMainTab] = useState<'perfil' | 'apariencia'>('perfil');
  const [activeSettingsTab, setActiveSettingsTab] = useState<'estilo' | 'tema' | 'color'>('estilo');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (targetUser) {
      setNombre(targetUser.nombre || '');
      setDni(targetUser.dni || '');
      setWhatsapp(targetUser.whatsapp || '');
      setFecha(targetUser.fecha_nacimiento || '');
      setSexo(targetUser.sexo || 'masculino');
      setContrasena(targetUser.contrasena || '');
      setRol(targetUser.rol || 'cliente');
      setIdEntrenador(targetUser.id_entrenador || '');
      setEstadoSuscripcion(targetUser.estado_suscripcion || 'activo');
      setTargetUIStyle(targetUser.estilo_diseno || 'neumorfico');
      setPermisoCambiarLogo(!!targetUser.permiso_cambiar_logo);
      setLogoPersonalizadoUrl(targetUser.logo_personalizado_url || '');
      setShowPassword(false);
    }
    if (isOpen) {
      setMainTab('perfil');
    }
  }, [targetUser, isOpen]);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setLogoPersonalizadoUrl(result);
        showToast('Logo cargado. Guarda los cambios para aplicarlo.', 'info');
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 480;
          const MAX_HEIGHT = 160;
          let width = img.width;
          let height = img.height;

          if (width > MAX_WIDTH || height > MAX_HEIGHT) {
            const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/png', 0.92);
            setLogoPersonalizadoUrl(dataUrl);
          } else {
            setLogoPersonalizadoUrl(ev.target?.result as string);
          }
          showToast('Logo optimizado. Recuerda guardar los cambios.', 'info');
        };
        img.src = ev.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setLogoPersonalizadoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!targetUser) return;

    if (!nombre.trim() || !dni.trim() || !contrasena.trim()) {
      showToast('DNI, nombre y contraseña son obligatorios.', 'warning');
      return;
    }

    const canAdminChangeRole = isEditingOther && currentUser?.rol === 'admin' && targetUser.rol !== 'admin';
    const nextRole: Role = canAdminChangeRole && (rol === 'cliente' || rol === 'entrenador') ? rol : targetUser.rol;
    const isDemotingTrainer = targetUser.rol === 'entrenador' && nextRole === 'cliente';
    const assignedAthletes = isDemotingTrainer
      ? usuarios.filter((u) => u.rol === 'cliente' && u.id_entrenador === targetUser.id)
      : [];

    if (isDemotingTrainer && assignedAthletes.length > 0) {
      const confirmed = await requestConfirm({
        title: 'Cambiar rol a Atleta',
        message: `${targetUser.nombre} tiene ${assignedAthletes.length} ${assignedAthletes.length === 1 ? 'atleta' : 'atletas'} asignados. Al cambiarlo a Atleta, quedarán sin entrenador asignado. ¿Deseas guardar el cambio?`,
        confirmText: 'Sí, guardar cambio',
        cancelText: 'Cancelar',
      });
      if (!confirmed) return;
    }

    setIsSaving(true);
    try {
      if (isDemotingTrainer && assignedAthletes.length > 0) {
        await Promise.all(
          assignedAthletes.map((ath) =>
            updateUsuario({
              ...ath,
              id_entrenador: undefined,
            })
          )
        );
      }

      await updateUsuario({
        ...targetUser,
        nombre: nombre.trim(),
        dni: dni.trim(),
        whatsapp: whatsapp.trim(),
        fecha_nacimiento: fecha,
        sexo,
        contrasena,
        rol: nextRole,
        estado_suscripcion,
        id_entrenador: nextRole === 'cliente' ? (id_entrenador || undefined) : undefined,
        color_acento: isEditingOther ? targetUser.color_acento : accentColor,
        modo_tema: isEditingOther ? targetUser.modo_tema : themeMode,
        estilo_diseno: isEditingOther ? targetUIStyle : uiStyle,
        permiso_cambiar_logo:
          currentUser?.rol === 'admin'
            ? (nextRole === 'entrenador' ? permisoCambiarLogo : false)
            : targetUser.permiso_cambiar_logo,
        logo_personalizado_url: logoPersonalizadoUrl || undefined,
      });

      if (nextRole === 'cliente' && id_entrenador && id_entrenador !== targetUser.id_entrenador) {
        await assignAthleteToTrainer(targetUser.id, id_entrenador);
      }
      showToast(isEditingOther ? 'Usuario actualizado correctamente.' : 'Ajustes guardados correctamente.', 'success');
      onClose();
    } catch (err) {
      console.error('Error saving user profile:', err);
      showToast('No se pudieron guardar los cambios. Intenta de nuevo.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!targetUser || !isEditingOther) return;
    const confirmed = await requestConfirm({
      title: 'Eliminar usuario',
      message: `¿Estás seguro de que deseas eliminar permanentemente a ${targetUser.nombre}?`,
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
    });
    if (confirmed) {
      try {
        await deleteUsuario(targetUser.id);
        showToast(`${targetUser.nombre} fue eliminado.`, 'info');
        onClose();
      } catch (err) {
        console.error('Error deleting user:', err);
        showToast('Error al eliminar el usuario.', 'error');
      }
    }
  };

  // Solo mostrar la opción de cambiar logo si el usuario es entrenador y tiene permiso autorizado por el admin
  const effectiveRole = isEditingOther && currentUser?.rol === 'admin' && targetUser?.rol !== 'admin' ? rol : targetUser?.rol;
  const canTrainerChangeLogo = (effectiveRole === 'entrenador' && targetUser?.permiso_cambiar_logo) || (currentUser?.rol === 'admin' && effectiveRole === 'entrenador');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-stretch sm:items-center justify-center sm:p-4"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl h-full sm:h-auto sm:max-h-[90dvh] bg-[var(--color-bg-base)] sm:rounded-3xl sm:border sm:border-[var(--color-border-subtle)] sm:shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center px-5 pt-4 pb-3 border-b border-[var(--color-border-subtle)] shrink-0">
              <div>
                <h2 className="text-xl font-bold text-[var(--color-text-main)]">
                  {isEditingOther ? 'Editar Usuario' : 'Ajustes de Cuenta'}
                </h2>
                {targetUser && (
                  <p className="text-xs text-[var(--color-text-muted)] font-medium">
                    {targetUser.nombre} • <span className="capitalize">{targetUser.rol}</span>
                  </p>
                )}
              </div>
              <NeuButton variant="circle" className="w-10 h-10 shadow-neu-flat" onClick={onClose} aria-label="Cerrar ajustes">
                <X className="w-5 h-5 text-[var(--color-text-muted)]" />
              </NeuButton>
            </div>

            {/* Tabs: Mi Perfil vs Apariencia (only when editing self) */}
            {!isEditingOther && (
              <div className="px-5 pt-3 shrink-0">
                <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setMainTab('perfil')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      mainTab === 'perfil'
                        ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                    }`}
                  >
                    <UserIcon className="w-4 h-4" />
                    <span>Mi Perfil</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMainTab('apariencia')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      mainTab === 'apariencia'
                        ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                    }`}
                  >
                    <Palette className="w-4 h-4" />
                    <span>Apariencia</span>
                  </button>
                </div>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
              {/* TAB: APARIENCIA */}
              {!isEditingOther && mainTab === 'apariencia' && (
                <NeuCard className="p-4 flex flex-col gap-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveSettingsTab('estilo')}
                      className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all text-center border cursor-pointer ${
                        activeSettingsTab === 'estilo'
                          ? 'shadow-neu-pressed border-[var(--color-accent-blue)] bg-[var(--color-surface-inset)] text-[var(--color-accent-blue)]'
                          : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] text-[var(--color-text-main)] hover:text-[var(--color-accent-blue)]'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                        activeSettingsTab === 'estilo'
                          ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                          : 'shadow-neu-flat text-[var(--color-accent-blue)]'
                      }`}>
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-xs">Estilo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSettingsTab('tema')}
                      className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all text-center border cursor-pointer ${
                        activeSettingsTab === 'tema'
                          ? 'shadow-neu-pressed border-[var(--color-accent-blue)] bg-[var(--color-surface-inset)] text-[var(--color-accent-blue)]'
                          : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] text-[var(--color-text-main)] hover:text-[var(--color-accent-blue)]'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                        activeSettingsTab === 'tema'
                          ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                          : 'shadow-neu-flat text-[var(--color-accent-blue)]'
                      }`}>
                        {themeMode === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                      </div>
                      <span className="font-bold text-xs">Tema</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveSettingsTab('color')}
                      className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all text-center border cursor-pointer ${
                        activeSettingsTab === 'color'
                          ? 'shadow-neu-pressed border-[var(--color-accent-blue)] bg-[var(--color-surface-inset)] text-[var(--color-accent-blue)]'
                          : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] text-[var(--color-text-main)] hover:text-[var(--color-accent-blue)]'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                        activeSettingsTab === 'color'
                          ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                          : 'shadow-neu-flat text-[var(--color-accent-blue)]'
                      }`}>
                        <Palette className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-xs">Color</span>
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    {activeSettingsTab === 'estilo' && (
                      <motion.div
                        key="tab-estilo"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                        className="p-3 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[var(--color-accent-blue)]" />
                          <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--color-text-muted)]">Estilo Visual</h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setUIStyle('soft_porcelain')}
                            className={`p-3 rounded-2xl text-left transition-all flex items-center justify-between border cursor-pointer ${
                              uiStyle === 'soft_porcelain'
                                ? 'shadow-neu-pressed border-[var(--color-accent-blue)] bg-[var(--color-surface-card)] ring-2 ring-[var(--color-accent-blue)]/30'
                                : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] hover:opacity-90'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] flex items-center justify-center shadow-sm">
                                <Layers className="w-4 h-4" />
                              </div>
                              <span className="font-bold text-xs text-[var(--color-text-main)]">Soft Porcelain 3D</span>
                            </div>
                            {uiStyle === 'soft_porcelain' && (
                              <div className="w-5 h-5 rounded-full bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setUIStyle('neumorfico')}
                            className={`p-3 rounded-2xl text-left transition-all flex items-center justify-between border cursor-pointer ${
                              uiStyle === 'neumorfico'
                                ? 'shadow-neu-pressed border-[var(--color-accent-blue)]/50 bg-[var(--color-surface-card)] ring-2 ring-[var(--color-accent-blue)]/30'
                                : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] hover:opacity-90'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl shadow-neu-flat flex items-center justify-center text-[var(--color-accent-blue)]">
                                <Layers className="w-4 h-4" />
                              </div>
                              <span className="font-bold text-xs text-[var(--color-text-main)]">Neumórfico Clásico</span>
                            </div>
                            {uiStyle === 'neumorfico' && (
                              <div className="w-5 h-5 rounded-full bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setUIStyle('modern_gold')}
                            className={`p-3 rounded-2xl text-left transition-all flex items-center justify-between border cursor-pointer ${
                              uiStyle === 'modern_gold'
                                ? 'shadow-neu-pressed border-amber-500/60 bg-[var(--color-surface-card)] ring-2 ring-amber-500/30'
                                : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] hover:opacity-90'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm">
                                <Sparkles className="w-4 h-4 fill-current" />
                              </div>
                              <span className="font-bold text-xs text-[var(--color-text-main)]">Fitness Gold</span>
                            </div>
                            {uiStyle === 'modern_gold' && (
                              <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setUIStyle('neon_lime');
                              setAccentColor('#CCFF00');
                              setThemeMode('dark');
                            }}
                            className={`p-3 rounded-2xl text-left transition-all flex items-center justify-between border cursor-pointer ${
                              uiStyle === 'neon_lime'
                                ? 'shadow-neu-pressed border-[#CCFF00] bg-black ring-2 ring-[#CCFF00]/40'
                                : 'shadow-neu-flat border-transparent bg-[var(--color-surface-card)] hover:opacity-90'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-black flex items-center justify-center shadow-[0_0_12px_rgba(204,255,0,0.4)]">
                                <Zap className="w-4 h-4 fill-current" />
                              </div>
                              <span className="font-bold text-xs text-[var(--color-text-main)]">Negro & Lima Neón</span>
                            </div>
                            {uiStyle === 'neon_lime' && (
                              <div className="w-5 h-5 rounded-full bg-[#CCFF00] text-black flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {activeSettingsTab === 'tema' && (
                      <motion.div
                        key="tab-tema"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                        className="p-3 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <Sun className="w-4 h-4 text-[var(--color-accent-blue)]" />
                          <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--color-text-muted)]">Modo Día / Noche</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setThemeMode('light')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                              themeMode === 'light'
                                ? 'shadow-neu-pressed text-[var(--color-accent-blue)] ring-1 ring-[var(--color-accent-blue)]/40 bg-[var(--color-surface-card)]'
                                : 'shadow-neu-flat text-[var(--color-text-muted)] bg-[var(--color-surface-card)]'
                            }`}
                          >
                            <Sun className="w-4 h-4" />
                            <span>Modo Día</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setThemeMode('dark')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                              themeMode === 'dark'
                                ? 'shadow-neu-pressed text-[var(--color-accent-blue)] ring-1 ring-[var(--color-accent-blue)]/40 bg-[var(--color-surface-card)]'
                                : 'shadow-neu-flat text-[var(--color-text-muted)] bg-[var(--color-surface-card)]'
                            }`}
                          >
                            <Moon className="w-4 h-4" />
                            <span>Modo Noche</span>
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {activeSettingsTab === 'color' && (
                      <motion.div
                        key="tab-color"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                        className="p-3 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] flex flex-col gap-2.5"
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <Palette className="w-4 h-4 text-[var(--color-accent-blue)]" />
                            <h3 className="font-bold text-xs uppercase tracking-wider text-[var(--color-text-muted)]">Color de Acento</h3>
                          </div>
                        </div>

                        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 my-1">
                          {ACCENT_PRESETS.map((color) => {
                            const isSelected = accentColor.toLowerCase() === color.value.toLowerCase();
                            const isBright = color.value.toUpperCase() === '#CCFF00' || color.value.toUpperCase() === '#F59E0B';
                            return (
                              <button
                                key={color.value}
                                type="button"
                                onClick={() => setAccentColor(color.value)}
                                title={color.name}
                                className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all cursor-pointer ${
                                  isSelected ? 'shadow-neu-pressed ring-1 ring-[var(--color-accent-blue)]/40' : 'shadow-neu-flat'
                                }`}
                              >
                                <div
                                  className="w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-transform group-hover:scale-105"
                                  style={{ backgroundColor: color.value }}
                                >
                                  {isSelected && <Check className={`w-4 h-4 stroke-[3] ${isBright ? 'text-black' : 'text-white'}`} />}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)]">
                          <label htmlFor="custom-color-input" className="cursor-pointer font-medium hover:text-[var(--color-text-main)]">
                            Color Personalizado:
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              id="custom-color-input"
                              type="color"
                              value={accentColor}
                              onChange={(e) => setAccentColor(e.target.value)}
                              className="w-7 h-7 rounded-lg border-0 cursor-pointer bg-transparent shadow-neu-flat"
                            />
                            <span className="font-mono text-[11px] font-bold text-[var(--color-text-main)] uppercase">
                              {accentColor}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Botón Cambiar Logo (Solo aparece cuando el administrador lo autoriza) */}
                  {canTrainerChangeLogo && (
                    <div className="pt-3 border-t border-[var(--color-border-subtle)]">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <ImageIcon className="w-4 h-4 text-[var(--color-accent-blue)]" />
                          <h3 className="font-bold text-sm text-[var(--color-text-main)]">Logo de Marca</h3>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          Autorizado por Admin
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)] mb-3">
                        Sube un archivo PNG o SVG para personalizar el encabezado con tu marca.
                      </p>

                      <div className="flex flex-col sm:flex-row items-center gap-3 p-3 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)]">
                        <div className="w-full sm:w-36 h-12 rounded-xl bg-white/40 dark:bg-black/30 border border-[var(--color-border-subtle)] flex items-center justify-center p-2 overflow-hidden">
                          {logoPersonalizadoUrl ? (
                            <img src={logoPersonalizadoUrl} alt="Logo preview" className="max-h-full max-w-full object-contain" />
                          ) : (
                            <span className="text-[10px] text-[var(--color-text-muted)] font-medium text-center">
                              Logo: GymBro
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/svg+xml,.png,.svg"
                            className="hidden"
                            onChange={handleLogoFileChange}
                          />
                          <NeuButton
                            type="button"
                            className="px-3.5 py-2 text-xs font-bold text-[var(--color-accent-blue)] flex items-center gap-1.5 shadow-neu-flat flex-1 sm:flex-initial"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Cambiar logo</span>
                          </NeuButton>

                          {logoPersonalizadoUrl && (
                            <NeuButton
                              type="button"
                              className="px-2.5 py-2 text-xs font-bold text-rose-500 flex items-center gap-1 shadow-neu-flat"
                              onClick={handleRemoveLogo}
                              title="Restaurar logo predeterminado"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Quitar</span>
                            </NeuButton>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <NeuButton
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSave()}
                    className="h-12 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold flex items-center justify-center gap-2 shadow-md"
                  >
                    {isSaving ? 'Guardando en la nube...' : 'Guardar Apariencia'}
                  </NeuButton>
                </NeuCard>
              )}

              {/* TAB: MI PERFIL (or Editing Other User) */}
              {(isEditingOther || mainTab === 'perfil') && (
                <NeuCard className="p-4">
                  <h3 className="font-bold text-sm text-[var(--color-text-main)] mb-3">Datos del Perfil</h3>
                  <form onSubmit={handleSave} className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <NeuInput label="DNI" value={dni} onChange={(e) => setDni(e.target.value)} required />
                      <NeuInput label="Nombre Completo" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
                      <NeuInput label="WhatsApp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Ej: 999888777" />
                      <NeuInput label="Fecha de Nacimiento" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-sm font-medium text-[var(--color-text-muted)] pl-2">Sexo</span>
                        <select 
                          className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-4 py-2.5 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30"
                          value={sexo}
                          onChange={(e) => setSexo(e.target.value as any)}
                        >
                          <option value="masculino">Masculino</option>
                          <option value="femenino">Femenino</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-sm font-medium text-[var(--color-text-muted)] pl-2">Contraseña</span>
                        <div className="relative flex items-center">
                          <input
                            type={showPassword ? "text" : "password"}
                            value={contrasena}
                            onChange={(e) => setContrasena(e.target.value)}
                            required
                            className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] pl-4 pr-11 py-2.5 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                            className="absolute right-2 w-8 h-8 rounded-xl flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isEditingOther && currentUser?.rol === 'admin' && targetUser?.rol !== 'admin' && (
                      <div className="flex flex-col gap-1.5 w-full">
                        <span className="text-sm font-medium text-[var(--color-text-muted)] pl-2 flex items-center gap-1.5">
                          <UserCog className="w-3.5 h-3.5 text-[var(--color-accent-blue)]" />
                          <span>Rol de la Cuenta</span>
                        </span>
                        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)]">
                          <button
                            type="button"
                            onClick={() => setRol('cliente')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              rol === 'cliente'
                                ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                            }`}
                          >
                            Atleta (Cliente)
                          </button>
                          <button
                            type="button"
                            onClick={() => setRol('entrenador')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              rol === 'entrenador'
                                ? 'bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                            }`}
                          >
                            Entrenador
                          </button>
                        </div>
                      </div>
                    )}

                    {(isEditingOther || currentUser?.rol === 'admin') && (
                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-sm font-medium text-[var(--color-text-muted)] pl-2">Suscripción</span>
                        <select 
                          className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-4 py-2.5 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30"
                          value={estado_suscripcion}
                          onChange={(e) => setEstadoSuscripcion(e.target.value as any)}
                        >
                          <option value="activo">Activo</option>
                          <option value="inactivo">Inactivo</option>
                        </select>
                      </div>
                    )}

                    {effectiveRole === 'cliente' && currentUser?.rol === 'admin' && (
                      <div className="flex flex-col gap-1 w-full">
                        <span className="text-sm font-medium text-[var(--color-text-muted)] pl-2">Entrenador Asignado</span>
                        <select 
                          className="w-full rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-4 py-2.5 text-[var(--color-text-main)] shadow-neu-pressed outline-none focus:ring-2 focus:ring-[var(--color-accent-blue)]/30"
                          value={id_entrenador}
                          onChange={(e) => setIdEntrenador(e.target.value)}
                        >
                          <option value="">-- Sin Entrenador Asignado --</option>
                          {usuarios.filter((u) => u.rol === 'entrenador' && u.id !== targetUser?.id).map((trainer) => (
                            <option key={trainer.id} value={trainer.id}>
                              {trainer.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Si el administrador está editando la ficha del entrenador */}
                    {effectiveRole === 'entrenador' && currentUser?.rol === 'admin' && (
                      <div className="flex flex-col gap-2 p-3 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)]">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-[var(--color-text-main)] block">
                              Autorizar a subir archivo PNG o SVG
                            </span>
                            <span className="text-[10px] text-[var(--color-text-muted)]">
                              Reemplazará la palabra "GymBro" en la esquina superior izquierda
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPermisoCambiarLogo(!permisoCambiarLogo)}
                            className="text-[var(--color-accent-blue)] p-1 transition-transform active:scale-95 cursor-pointer"
                          >
                            {permisoCambiarLogo ? (
                              <CheckSquare className="w-5 h-5 text-[var(--color-accent-blue)] fill-current" />
                            ) : (
                              <Square className="w-5 h-5 text-[var(--color-text-muted)]" />
                            )}
                          </button>
                        </div>

                        {permisoCambiarLogo && (
                          <div className="pt-2 border-t border-[var(--color-border-subtle)] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {logoPersonalizadoUrl ? (
                                <img src={logoPersonalizadoUrl} alt="Logo" className="h-6 w-auto max-w-[80px] object-contain" />
                              ) : (
                                <span className="text-[10px] text-[var(--color-text-muted)] italic">Sin logo subido todavía</span>
                              )}
                            </div>
                            {logoPersonalizadoUrl && (
                              <button
                                type="button"
                                onClick={handleRemoveLogo}
                                className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                              >
                                Eliminar logo
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <NeuButton 
                      type="submit" 
                      disabled={isSaving}
                      className="mt-2 h-12 bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold flex items-center justify-center gap-2 shadow-md"
                    >
                      {isSaving ? 'Guardando en la nube...' : 'Guardar Cambios'}
                    </NeuButton>

                    {isEditingOther && currentUser?.rol === 'admin' && (
                      <NeuButton type="button" onClick={handleDelete} className="mt-1 h-12 text-rose-500 font-bold border border-rose-500/30">
                        Eliminar Usuario
                      </NeuButton>
                    )}
                  </form>
                </NeuCard>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
