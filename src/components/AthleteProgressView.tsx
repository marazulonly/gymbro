import { useState, useMemo } from "react";
import { useStore, getClientActiveRoutines, getDiaSemanaNombre, getDiaSemanaCorto } from "@/store";
import { NeuCard } from "./ui/NeuCard";
import { NeuButton } from "./ui/NeuButton";
import { 
  Check, 
  ChevronDown, 
  Dumbbell, 
  ArrowLeft, 
  Scale, 
  Clock,
  BarChart3
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { Usuario } from "@/types";
import { FichaEstadisticasUsoModal } from "./FichaEstadisticasUsoModal";
import { RegistroEjerciciosRealizadosModal } from "./RegistroEjerciciosRealizadosModal";

interface Props {
  athleteId?: string;
  isTrainerView?: boolean;
  onBack?: () => void;
  onOpenPhysicalFicha?: () => void;
}

const MONTHS = [
  "Todos",
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

export function AthleteProgressView({ 
  athleteId, 
  isTrainerView = false, 
  onBack,
  onOpenPhysicalFicha 
}: Props) {
  const {
    currentUser,
    usuarios,
    rutinas,
    ejerciciosRutina,
    ejercicios,
    ejerciciosRealizados,
    progresosParciales,
  } = useStore();

  // Find target athlete
  const athlete: Usuario | undefined = useMemo(() => {
    if (athleteId) {
      return usuarios.find((u) => u.id === athleteId);
    }
    return currentUser || undefined;
  }, [athleteId, usuarios, currentUser]);

  // Active routines (recommended days, rest days filtered out)
  const activeRoutines = useMemo(() => {
    return getClientActiveRoutines(rutinas, athlete);
  }, [rutinas, athlete]);

  // Real completed exercise logs for this athlete
  const athleteLogs = useMemo(() => {
    if (!athlete?.id) return [];
    return ejerciciosRealizados.filter((log) => log.id_cliente === athlete.id);
  }, [ejerciciosRealizados, athlete?.id]);

  // Dynamic lift options built from real athlete logs & routines
  const liftOptions = useMemo(() => {
    const map = new Map<string, string>();
    athleteLogs.forEach((log) => {
      if (log.id_ejercicio && log.nombre_ejercicio) {
        map.set(log.id_ejercicio, log.nombre_ejercicio);
      }
    });
    activeRoutines.forEach((r) => {
      ejerciciosRutina
        .filter((er) => er.id_rutina === r.id)
        .forEach((er) => {
          const ex = ejercicios.find((e) => e.id === er.id_ejercicio);
          if (ex && !map.has(ex.id)) {
            map.set(ex.id, ex.nombre);
          }
        });
    });
    return [
      { id: "general", label: "Carga Máxima / Sesión" },
      ...Array.from(map.entries()).map(([id, label]) => ({ id, label })),
    ];
  }, [athleteLogs, activeRoutines, ejerciciosRutina, ejercicios]);

  const [selectedLift, setSelectedLift] = useState<string>("general");
  const [isLiftSelectorOpen, setIsLiftSelectorOpen] = useState(false);

  // Modals for statistics sheet and exercise logs
  const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);

  // Month selector state (defaults to Todos or current month; defaults to current month if logs exist, otherwise Todos so real history is immediately visible)
  const currentMonthName = MONTHS[new Date().getMonth() + 1] || "Todos";
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const hasCurrentMonthLogs = athleteLogs.some((log) => {
      const m = Number(log.fecha?.split("-")[1]);
      return m === new Date().getMonth() + 1;
    });
    return hasCurrentMonthLogs ? currentMonthName : "Todos";
  });
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);

  // Selected routine/day from the recommended days row
  const todayDay = new Date().getDay();
  const initialRoutineId = useMemo(() => {
    const todayRoutine = activeRoutines.find((r) => r.dia_semana === todayDay);
    return todayRoutine ? todayRoutine.id : (activeRoutines[0]?.id || "");
  }, [activeRoutines, todayDay]);

  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(initialRoutineId);

  // Selected routine object
  const currentRoutine = useMemo(() => {
    return activeRoutines.find((r) => r.id === selectedRoutineId) || activeRoutines[0];
  }, [activeRoutines, selectedRoutineId]);

  // Exercises for the selected routine
  const currentExercises = useMemo(() => {
    if (!currentRoutine) return [];
    return ejerciciosRutina.filter((er) => er.id_rutina === currentRoutine.id);
  }, [ejerciciosRutina, currentRoutine]);

  // Real chart data derived strictly from athleteLogs
  const chartData = useMemo(() => {
    const monthNumber = MONTHS.indexOf(selectedMonth); // 0 => "Todos", 1..12 => Jan..Dec
    const filtered = athleteLogs
      .filter((log) => {
        if (monthNumber > 0) {
          const logMonth = Number(log.fecha?.split("-")[1]);
          if (logMonth !== monthNumber) return false;
        }
        if (selectedLift !== "general" && log.id_ejercicio !== selectedLift) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.fin_timestamp || 0) - (b.fin_timestamp || 0));

    return filtered.slice(-14).map((log) => {
      const maxKg = log.series.reduce((max, s) => Math.max(max, Number(s.peso_kg) || 0), 0);
      const totalReps = log.series.reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
      const parts = (log.fecha || "").split("-");
      const shortDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : log.fecha;
      return {
        name: shortDate,
        value: maxKg > 0 ? maxKg : totalReps,
        unit: maxKg > 0 ? "kg" : "reps",
        exercise: log.nombre_ejercicio,
      };
    });
  }, [athleteLogs, selectedMonth, selectedLift]);

  const selectedLiftLabel = liftOptions.find((l) => l.id === selectedLift)?.label || "Carga Máxima";

  return (
    <div className="flex flex-col gap-4 h-full pb-10">
      {/* Header */}
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          {isTrainerView && onBack && (
            <NeuButton
              variant="circle"
              className="w-10 h-10 shadow-neu-flat text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]"
              onClick={onBack}
              title="Volver a gestión de atletas"
            >
              <ArrowLeft className="w-5 h-5" />
            </NeuButton>
          )}
          <div>
            <h2 className="text-2xl font-bold text-[var(--color-text-main)] tracking-tight">
              {isTrainerView ? "Progreso del Atleta" : "Tu Progreso"}
            </h2>
            {isTrainerView && athlete && (
              <p className="text-xs text-[var(--color-accent-blue)] font-semibold mt-0.5">
                Atleta: {athlete.nombre}
              </p>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <NeuButton
            className="text-xs font-bold text-[var(--color-accent-green)] px-2.5 py-1.5 flex items-center gap-1 shadow-neu-flat"
            onClick={() => setIsLogModalOpen(true)}
            title="Ver registro de ejercicios realizados"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Realizados ({athleteLogs.length})</span>
          </NeuButton>

          <NeuButton
            className="text-xs font-bold text-[var(--color-accent-blue)] px-2.5 py-1.5 flex items-center gap-1 shadow-neu-flat"
            onClick={() => setIsUsageModalOpen(true)}
            title="Ver tiempos de uso"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Tiempos de Uso</span>
          </NeuButton>

          {onOpenPhysicalFicha && (
            <NeuButton
              className="text-xs font-bold text-[var(--color-text-muted)] px-2.5 py-1.5 flex items-center gap-1 shadow-neu-flat"
              onClick={onOpenPhysicalFicha}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Ficha Física</span>
            </NeuButton>
          )}
        </div>
      </div>

      {/* Real Performance Chart Card */}
      <NeuCard className="p-4 flex flex-col gap-2 rounded-2xl">
        <div className="flex justify-between items-center gap-2 relative">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold text-sm text-[var(--color-text-main)] truncate">
              Evolución: {selectedLiftLabel}
            </span>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsLiftSelectorOpen(!isLiftSelectorOpen)}
              className="text-[11px] font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] px-2.5 py-1 rounded-xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] shadow-neu-flat flex items-center gap-1 cursor-pointer max-w-[155px]"
            >
              <span className="truncate">{selectedLift === "general" ? "Todos" : selectedLiftLabel}</span>
              <ChevronDown className="w-3 h-3 text-[var(--color-text-muted)] shrink-0" />
            </button>

            <AnimatePresence>
              {isLiftSelectorOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  className="absolute right-0 top-full mt-1.5 z-30 bg-[var(--color-surface-card)] shadow-xl rounded-xl p-1.5 w-48 max-h-56 overflow-y-auto border border-[var(--color-border-subtle)] flex flex-col gap-0.5"
                >
                  {liftOptions.map((lift) => (
                    <button
                      key={lift.id}
                      type="button"
                      onClick={() => {
                        setSelectedLift(lift.id);
                        setIsLiftSelectorOpen(false);
                      }}
                      className={`text-left px-2.5 py-1.5 text-xs rounded-lg font-medium transition-colors cursor-pointer truncate ${
                        selectedLift === lift.id
                          ? "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold"
                          : "text-[var(--color-text-main)] hover:bg-[var(--color-surface-inset)]"
                      }`}
                    >
                      {lift.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Chart or Honest Empty State */}
        {chartData.length === 0 ? (
          <div className="h-44 w-full flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)]">
            <BarChart3 className="w-8 h-8 text-[var(--color-text-muted)] opacity-45 mb-2" />
            <p className="text-xs font-bold text-[var(--color-text-main)]">
              Sin registros en {selectedMonth === "Todos" ? "el historial" : selectedMonth}
            </p>
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 max-w-xs">
              Completa ejercicios en la pestaña Entrenar para visualizar aquí tu evolución real de cargas.
            </p>
          </div>
        ) : (
          <div className="h-44 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValueReal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-accent-blue)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-accent-blue)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-text-muted)" strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: "var(--color-text-muted)", fontSize: 11, fontWeight: 500 }}
                />
                <YAxis 
                  domain={[0, "auto"]} 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: "var(--color-text-muted)", fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip 
                  contentStyle={{
                    borderRadius: "14px",
                    border: "1px solid var(--color-border-subtle)",
                    backgroundColor: "var(--color-surface-card)",
                    boxShadow: "var(--neu-flat)",
                    fontSize: "12px",
                    fontWeight: "bold",
                    color: "var(--color-text-main)",
                  }}
                  formatter={(value: any, _name: any, item: any) => [
                    `${value} ${item?.payload?.unit || "kg"}`,
                    item?.payload?.exercise || "Registro",
                  ]}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="var(--color-accent-blue)" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorValueReal)" 
                  dot={{ r: 3.5, fill: "var(--color-accent-blue)", strokeWidth: 1, stroke: "var(--color-surface-card)" }}
                  activeDot={{ r: 6, fill: "var(--color-accent-blue)", stroke: "var(--color-surface-card)", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </NeuCard>

      {/* Mes: Selector row */}
      <div className="flex justify-between items-center px-1">
        <span className="font-bold text-base text-[var(--color-text-main)]">Periodo:</span>

        <div className="relative">
          <button
            id="btn-select-month"
            type="button"
            onClick={() => setIsMonthPickerOpen(!isMonthPickerOpen)}
            className="flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border-subtle)] shadow-neu-flat text-xs font-bold text-[var(--color-text-main)] hover:shadow-neu-pressed active:shadow-neu-pressed transition-all cursor-pointer"
          >
            <span>{selectedMonth}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
          </button>

          <AnimatePresence>
            {isMonthPickerOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.95 }}
                className="absolute right-0 top-full mt-2 z-30 bg-[var(--color-surface-card)] shadow-xl rounded-2xl p-2 w-40 max-h-56 overflow-y-auto border border-[var(--color-border-subtle)] flex flex-col gap-1"
              >
                {MONTHS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMonth(m);
                      setIsMonthPickerOpen(false);
                    }}
                    className={`text-left px-3 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                      selectedMonth === m
                        ? "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] font-bold shadow-sm"
                        : "text-[var(--color-text-main)] hover:bg-[var(--color-surface-inset)]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* All active recommended routine days in a single horizontal row */}
      <div className="w-full">
        {activeRoutines.length === 0 ? (
          <div className="w-full p-4 rounded-2xl bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] shadow-neu-pressed text-center text-xs text-[var(--color-text-muted)]">
            No hay rutinas recomendadas programadas para este atleta.
          </div>
        ) : (
          <div 
            className="w-full grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${activeRoutines.length}, minmax(0, 1fr))`,
            }}
          >
            {activeRoutines.map((routine, idx) => {
              const isSelected = routine.id === currentRoutine?.id;
              const formattedNumber = String(idx + 1).padStart(2, "0");
              const dayShort = getDiaSemanaCorto(routine.dia_semana);

              return (
                <button
                  key={routine.id}
                  type="button"
                  id={`progress-day-${routine.id}`}
                  onClick={() => setSelectedRoutineId(routine.id)}
                  title={`${getDiaSemanaNombre(routine.dia_semana)}: ${routine.nombre_sesion}`}
                  className={`py-3 px-1 rounded-2xl flex flex-col items-center justify-center transition-all duration-200 select-none cursor-pointer border ${
                    isSelected
                      ? "bg-[var(--color-surface-inset)] shadow-neu-pressed text-[var(--color-accent-blue)] border-[var(--color-accent-blue)]/50 ring-2 ring-[var(--color-accent-blue)]/25"
                      : "bg-[var(--color-surface-card)] shadow-neu-flat text-[var(--color-text-main)] border-[var(--color-border-subtle)] hover:text-[var(--color-accent-blue)] active:shadow-neu-pressed"
                  }`}
                >
                  <span className={`text-xs font-bold leading-tight tabular-nums ${isSelected ? "text-[var(--color-accent-blue)]" : "text-[var(--color-text-main)]"}`}>
                    {formattedNumber}
                  </span>

                  <span className={`text-[10px] font-semibold uppercase tracking-wider mt-0.5 ${
                    isSelected ? "text-[var(--color-accent-blue)]" : "text-[var(--color-text-muted)]"
                  }`}>
                    {dayShort}
                  </span>

                  <div className="mt-1 flex items-center justify-center h-2">
                    <span 
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        isSelected 
                          ? "bg-[var(--color-accent-blue)] ring-2 ring-[var(--color-accent-blue)]/40" 
                          : "bg-[var(--color-accent-blue)]"
                      }`} 
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Routines & Exercises for the selected day (Strictly Real Status) */}
      <div className="flex flex-col gap-3">
        {currentRoutine ? (
          <>
            <div className="flex justify-between items-center px-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-accent-blue)] shrink-0">
                  {getDiaSemanaNombre(currentRoutine.dia_semana)}
                </span>
                <span className="text-xs text-[var(--color-text-muted)] truncate">• {currentRoutine.nombre_sesion}</span>
              </div>
              <span className="text-[10px] font-bold text-[var(--color-text-muted)] bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] px-2 py-0.5 rounded-md shadow-neu-pressed shrink-0">
                {currentExercises.length} ejercicios
              </span>
            </div>

            {currentExercises.length === 0 ? (
              <NeuCard inset className="p-4 text-center text-xs text-[var(--color-text-muted)]">
                Esta sesión aún no tiene ejercicios asignados por el entrenador.
              </NeuCard>
            ) : (
              currentExercises.map((er) => {
                const exercise = ejercicios.find((e) => e.id === er.id_ejercicio);
                const seriesTarget = er.series_objetivo || 4;
                const completedLog = athleteLogs.find(
                  (l) => l.id_rutina === currentRoutine.id && l.id_ejercicio_rutina === er.id && l.completado
                );
                const partial = progresosParciales[er.id];
                const isCompleted = !!completedLog;
                const partialCount = partial?.series?.length || 0;
                const maxLoggedKg = completedLog?.series?.reduce(
                  (max, s) => Math.max(max, Number(s.peso_kg) || 0),
                  0
                );

                const statusText = isCompleted
                  ? `${seriesTarget} series completadas${maxLoggedKg ? ` • Máx ${maxLoggedKg} kg` : ""}`
                  : partialCount > 0
                  ? `${partialCount}/${seriesTarget} series en curso`
                  : `${seriesTarget} series × ${er.reps_objetivo || "10-12"} reps`;

                return (
                  <NeuCard
                    key={er.id}
                    className="p-3.5 flex items-center justify-between rounded-2xl transition-all"
                  >
                    <div className="flex flex-col pr-2 min-w-0">
                      <span className="font-bold text-[var(--color-text-main)] text-sm leading-tight truncate">
                        {exercise?.nombre || currentRoutine.nombre_sesion}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)] mt-0.5 font-medium tabular-nums">
                        {statusText}
                      </span>
                    </div>

                    <div
                      title={isCompleted ? "Completado" : partialCount > 0 ? "En progreso" : "Pendiente"}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                        isCompleted
                          ? "bg-[var(--color-accent-blue)] text-[var(--color-accent-contrast)] shadow-md ring-2 ring-[var(--color-accent-blue)]/30"
                          : partialCount > 0
                          ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                          : "bg-[var(--color-surface-inset)] border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]/60"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4 stroke-[2.8]" />
                      ) : (
                        <Dumbbell className="w-4 h-4" />
                      )}
                    </div>
                  </NeuCard>
                );
              })
            )}
          </>
        ) : (
          <NeuCard inset className="p-6 text-center text-xs text-[var(--color-text-muted)]">
            Selecciona un día para ver las rutinas recomendadas.
          </NeuCard>
        )}
      </div>

      <FichaEstadisticasUsoModal
        isOpen={isUsageModalOpen}
        onClose={() => setIsUsageModalOpen(false)}
        initialUserId={athlete?.id}
      />

      <RegistroEjerciciosRealizadosModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        initialAthleteId={athlete?.id}
      />
    </div>
  );
}
