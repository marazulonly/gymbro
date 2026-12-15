import React, { useState, useMemo } from "react";
import { useStore } from "@/store";
import { LogOut, Dumbbell, Users, Settings, Home, Activity, ClipboardList, User, Database, Heart, Calendar, CreditCard } from "lucide-react";
import { NeuButton } from "./ui/NeuButton";
import { motion, AnimatePresence } from "motion/react";
import { ProfileModal } from "./ProfileModal";
import { GymBroWordmarkLogo } from "./GymBroWordmarkLogo";
import { calcularSemaforoPago } from "@/utils/subscriptionUtils";


export function Layout({ children }: { children: (activeTab: number, setActiveTab: (tab: number) => void) => React.ReactNode }) {
  const { currentRole, logout, currentUser, isCloudReady, uiStyle, usuarios } = useStore();
  const [activeTab, setActiveTab] = useState(0);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Logo personalizado: si el usuario es entrenador y tiene logo, o si es atleta y su entrenador asignado tiene logo
  const customLogoUrl = useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.logo_personalizado_url) return currentUser.logo_personalizado_url;
    if (currentUser.rol === 'cliente' && currentUser.id_entrenador) {
      const trainer = usuarios.find(u => u.id === currentUser.id_entrenador);
      if (trainer?.logo_personalizado_url) return trainer.logo_personalizado_url;
    }
    return null;
  }, [currentUser, usuarios]);

  const getNavItems = () => {
    switch (currentRole) {
      case 'admin':
        return [
          { icon: <Activity className="w-5 h-5" />, label: "Panel" },
          { icon: <Users className="w-5 h-5" />, label: "Cuentas" },
          { icon: <Settings className="w-5 h-5" />, label: "Biblioteca" },
        ];
      case 'entrenador':
        return [
          { icon: <Users className="w-5 h-5" />, label: "Atletas" },
          { icon: <ClipboardList className="w-5 h-5" />, label: "Rutinas" },
          { icon: <Database className="w-5 h-5" />, label: "Ejercicios" },
          { icon: <Activity className="w-5 h-5" />, label: "Revisiones" },
          { icon: <CreditCard className="w-5 h-5" />, label: "Pagos", title: "Membresía y Pagos" },
        ];
      case 'cliente':
      default: {
        const semaforoInfo = calcularSemaforoPago(currentUser?.suscripcion?.fecha_fin);
        
        // El color del ícono es gris normal mientras está con los pagos al día, o ámbar, rojo o negro según el semáforo
        let semaforoIconColor = "text-[var(--color-text-muted)]";
        if (semaforoInfo.semaforo === "ambar") {
          semaforoIconColor = "text-amber-500";
        } else if (semaforoInfo.semaforo === "rojo") {
          semaforoIconColor = "text-rose-500";
        } else if (semaforoInfo.semaforo === "negro") {
          semaforoIconColor = "text-slate-900 dark:text-slate-200";
        }

        return [
          { 
            icon: uiStyle === 'modern_gold' 
              ? <Heart className={`w-5 h-5 ${activeTab === 0 ? "fill-current text-slate-900 dark:text-white" : ""}`} /> 
              : <Home className="w-5 h-5" />, 
            label: "Hoy" 
          },
          { 
            icon: uiStyle === 'modern_gold' 
              ? <Calendar className={`w-5 h-5 ${activeTab === 1 ? "stroke-[2.5] text-slate-900 dark:text-white" : ""}`} /> 
              : <Dumbbell className="w-5 h-5" />, 
            label: "Entrenar" 
          },
          { 
            icon: uiStyle === 'modern_gold' 
              ? <User className={`w-5 h-5 ${activeTab === 2 ? "fill-current text-slate-900 dark:text-white" : ""}`} /> 
              : <Activity className="w-5 h-5" />, 
            label: "Progreso" 
          },
          {
            icon: (
              <div className="relative flex items-center justify-center">
                <CreditCard
                  className={`w-5 h-5 transition-colors ${
                    activeTab === 3
                      ? uiStyle === 'soft_porcelain'
                        ? "text-[var(--color-accent-contrast)]"
                        : uiStyle === 'modern_gold'
                        ? "text-[var(--color-accent-amber)]"
                        : uiStyle === 'neon_lime'
                        ? "text-black stroke-[2.5]"
                        : "text-[var(--color-accent-blue)]"
                      : semaforoIconColor
                  }`}
                />
                {semaforoInfo.semaforo !== 'verde' && semaforoInfo.semaforo !== 'sin_registro' && (
                  <span
                    className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
                      semaforoInfo.semaforo === 'ambar'
                        ? 'bg-amber-500 ring-2 ring-[var(--color-bg-base)]'
                        : semaforoInfo.semaforo === 'rojo'
                        ? 'bg-rose-500 ring-2 ring-[var(--color-bg-base)] animate-pulse'
                        : 'bg-black dark:bg-white ring-2 ring-rose-500'
                    }`}
                  />
                )}
              </div>
            ),
            label: "Pagos",
            title: "Membresía y Pagos",
          },
        ];
      }
    }
  };

  const navItems = getNavItems();
  const isNeonLime = uiStyle === 'neon_lime';
  const isModernGold = uiStyle === 'modern_gold';
  const isSoftPorcelain = uiStyle === 'soft_porcelain';
  const isAthleteHomeScreen = currentRole === 'cliente' && activeTab === 0;
  const containerWidthClass = currentRole === 'cliente'
    ? 'max-w-full sm:max-w-md'
    : 'max-w-full md:max-w-4xl lg:max-w-6xl';

  return (
    <div className={`flex flex-col h-[100dvh] w-full ${containerWidthClass} mx-auto overflow-hidden relative ${
      isNeonLime
        ? "bg-black font-sans text-white"
        : isModernGold 
        ? "bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100" 
        : "bg-[var(--color-bg-base)] text-[var(--color-text-main)]"
    }`}>
      {/* Top Header */}
      {isNeonLime ? (
        <header className="z-10 px-4 md:px-6 pt-3 pb-2.5 flex justify-between items-center bg-black/95 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center gap-2">
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt="Logo"
                className="h-7 max-h-8 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <GymBroWordmarkLogo
                className="h-7 w-auto text-white"
                gymColor="#FFFFFF"
                broColor="#CCFF00"
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentUser?.nombre && (
              <span className="text-xs font-bold text-white truncate max-w-[140px] sm:max-w-[220px]">
                {currentUser.nombre}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              title="Ajustes y Personalización"
              className="w-9 h-9 rounded-full bg-[#181818] border border-white/15 text-[#CCFF00] flex items-center justify-center shadow-sm hover:bg-[#CCFF00] hover:text-black active:scale-95 transition-all cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="w-9 h-9 rounded-full bg-[#181818] border border-white/15 text-zinc-400 flex items-center justify-center hover:text-rose-400 active:scale-95 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : isSoftPorcelain ? (
        <header className="z-10 px-4 md:px-6 pt-3 pb-2.5 flex justify-between items-center bg-[var(--color-bg-base)]/90 backdrop-blur-md">
          <div className="flex items-center gap-2">
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt="Logo"
                className="h-7 max-h-8 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <GymBroWordmarkLogo
                className="h-6 w-auto text-[var(--color-text-main)]"
                gymColor="currentColor"
                broColor={currentUser?.color_acento || "var(--color-accent-blue)"}
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentUser?.nombre && (
              <span className="text-xs font-bold text-[var(--color-text-main)] truncate max-w-[140px] sm:max-w-[220px]">
                {currentUser.nombre}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              title="Ajustes y Personalización"
              className="w-9 h-9 rounded-full bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] flex items-center justify-center shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              className="w-9 h-9 rounded-full shadow-neu-flat flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-accent-amber)] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : (
        <header className={`z-10 px-4 md:px-6 pt-3 pb-2 flex justify-between items-center transition-colors ${
          isModernGold 
            ? "bg-amber-400 dark:bg-amber-500 text-slate-950 border-b border-amber-300/40" 
            : "bg-[var(--color-bg-base)]/80 backdrop-blur-md"
        }`}>
          <div className="flex items-center gap-2">
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt="Logo"
                className="h-7 max-h-8 w-auto max-w-[140px] object-contain"
              />
            ) : (
              <GymBroWordmarkLogo
                className={`h-7 w-auto ${isModernGold ? "text-slate-950" : "text-[var(--color-text-main)]"}`}
                gymColor={isModernGold ? "#020617" : "currentColor"}
                broColor={currentUser?.color_acento || "var(--color-accent-blue)"}
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isAthleteHomeScreen && (
              <div className="flex flex-col items-end">
                <span className={`text-xs font-bold leading-tight truncate max-w-[140px] sm:max-w-[220px] ${isModernGold ? "text-slate-950" : "text-[var(--color-text-main)]"}`}>
                  {currentUser?.nombre}
                </span>
              </div>
            )}

            {isModernGold ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(true)}
                  title="Ajustes y Personalización"
                  className="w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={logout}
                  title="Cerrar sesión"
                  className="w-9 h-9 rounded-full bg-slate-950/10 text-slate-950 flex items-center justify-center hover:bg-slate-950/20 active:scale-95 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <NeuButton 
                  variant="circle" 
                  className="w-10 h-10 shadow-neu-flat text-[var(--color-accent-blue)]" 
                  onClick={() => setIsProfileOpen(true)}
                  title="Ajustes y Personalización"
                >
                  <Settings className="w-4 h-4" />
                </NeuButton>
                <NeuButton 
                  variant="circle" 
                  className="w-10 h-10 shadow-neu-flat text-[var(--color-text-muted)]" 
                  onClick={logout}
                  title="Cerrar sesión"
                >
                  <LogOut className="w-4 h-4" />
                </NeuButton>
              </>
            )}
          </div>
        </header>
      )}

      {/* Main Content Area - Generous pb-36 ensuring no cards collide with or hide under footer in any view */}
      <main className="flex-1 overflow-y-auto overscroll-contain px-4 md:px-6 pb-36 pt-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentRole}-${activeTab}-${uiStyle}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="min-h-full"
          >
             {children(activeTab, setActiveTab)}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      {isNeonLime ? (
        <nav className="absolute bottom-3 left-0 right-0 px-4 z-30 pointer-events-none">
          <div className="pointer-events-auto max-w-[420px] mx-auto bg-[#121212]/95 backdrop-blur-xl rounded-full px-3 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.85)] border border-white/10 flex justify-around items-center">
            {navItems.map((item, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className="relative flex flex-col items-center justify-center min-w-[48px] min-h-[48px] py-0.5 transition-all cursor-pointer"
                  title={item.title || item.label}
                  aria-label={item.title || item.label || `Tab ${idx + 1}`}
                >
                  <div
                    className={`flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300 ${
                      isActive
                        ? "bg-[#CCFF00] text-black font-extrabold shadow-[0_0_16px_rgba(204,255,0,0.45)] scale-105"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {item.icon}
                  </div>
                  {item.label && (
                    <span className={`text-[9px] leading-tight tracking-tight mt-0.5 ${isActive ? "font-bold text-[#CCFF00]" : "text-zinc-400 font-medium"}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      ) : isSoftPorcelain ? (
        <nav className="absolute bottom-3 left-0 right-0 px-4 z-30 pointer-events-none">
          <div className="pointer-events-auto max-w-[420px] mx-auto bg-[var(--color-bg-base)] rounded-[28px] px-3 py-1.5 shadow-neu-flat border border-white/60 dark:border-slate-800/60 flex justify-around items-center">
            {navItems.map((item, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className="relative flex flex-col items-center justify-center min-w-[48px] min-h-[48px] py-0.5 cursor-pointer"
                  title={item.title || item.label}
                  aria-label={item.title || item.label || `Tab ${idx + 1}`}
                >
                  <div
                    className={`flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300 ${
                      isActive
                        ? "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-sm"
                        : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
                    }`}
                  >
                    {item.icon}
                  </div>
                  {item.label && (
                    <span className={`text-[9px] leading-tight tracking-tight mt-0.5 ${isActive ? "font-bold text-[var(--color-accent-blue)]" : "text-[var(--color-text-muted)] font-medium"}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      ) : isModernGold ? (
        <nav className="absolute bottom-3 left-0 right-0 px-4 z-30 pointer-events-none">
          <div className="pointer-events-auto max-w-[420px] mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg rounded-full px-3 py-2 shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-100 dark:border-slate-800 flex justify-around items-center">
            {navItems.map((item, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-transform cursor-pointer ${
                    isActive ? "scale-105 text-[var(--color-accent-amber)] font-bold" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  }`}
                  title={item.title || item.label}
                  aria-label={item.title || item.label || `Tab ${idx + 1}`}
                >
                  <div className="flex items-center justify-center">
                    {item.icon}
                  </div>
                  {item.label && (
                    <span className={`text-[10px] leading-tight tracking-tight mt-0.5 ${isActive ? "font-bold text-[var(--color-accent-amber)]" : "font-medium"}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      ) : (
        <nav className="absolute bottom-0 left-0 right-0 px-4 py-2.5 bg-[var(--color-bg-base)]/90 backdrop-blur-md z-20 pointer-events-none">
          <div className="pointer-events-auto max-w-[420px] mx-auto flex justify-around items-center px-2 py-1.5 rounded-2xl shadow-neu-flat">
            {navItems.map((item, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTab(idx)}
                  title={item.title || item.label}
                  aria-label={item.title || item.label || `Tab ${idx + 1}`}
                  className="relative flex flex-col items-center justify-center min-w-[48px] min-h-[48px] py-0.5 cursor-pointer"
                >
                  <div
                    className={`flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300 ${
                      isActive
                        ? "shadow-neu-pressed text-[var(--color-accent-blue)]"
                        : "text-[var(--color-text-muted)]"
                    }`}
                  >
                    {item.icon}
                  </div>
                  {item.label && (
                    <span className={`text-[9px] leading-tight tracking-tight mt-0.5 ${isActive ? "font-bold text-[var(--color-accent-blue)]" : "text-[var(--color-text-muted)] font-medium"}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </div>
  );
}
