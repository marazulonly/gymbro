import { motion, AnimatePresence } from "motion/react";
import { FileText, AlertCircle, X, MessageCircle } from "lucide-react";
import { NeuButton } from "@/components/ui/NeuButton";

interface MissingFichaModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainerName?: string;
  trainerWhatsapp?: string;
}

function buildWhatsappUrl(rawPhone?: string, trainerName?: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  const fullNumber = digits.length === 9 ? `51${digits}` : digits;
  const msg = `Hola${trainerName ? ` ${trainerName}` : ""}, necesito que registres mi Ficha Inicial en GymBro para poder iniciar mis entrenamientos.`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(msg)}`;
}

export function MissingFichaModal({ isOpen, onClose, trainerName, trainerWhatsapp }: MissingFichaModalProps) {
  const whatsappUrl = buildWhatsappUrl(trainerWhatsapp, trainerName);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[var(--color-surface-card)] p-5 shadow-2xl border border-amber-500/30 text-center flex flex-col items-center gap-3 relative"
          >
            <NeuButton
              variant="circle"
              className="absolute top-3 right-3 w-9 h-9 text-[var(--color-text-muted)]"
              onClick={onClose}
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </NeuButton>

            <div className="w-13 h-13 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-neu-flat mt-1">
              <FileText className="w-6 h-6" />
            </div>

            <div className="flex flex-col gap-1.5 px-1">
              <h3 className="text-base font-bold text-[var(--color-text-main)]">
                Ficha Inicial Requerida
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                Antes de iniciar el entrenamiento, tu entrenador{trainerName ? ` (${trainerName})` : ""} debe crear tu <strong>Ficha Inicial</strong> con tus medidas de referencia para evaluar tu progreso.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-800 dark:text-amber-300 text-left flex items-start gap-2 w-full">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Comunícate con tu entrenador para que registre tu Ficha Inicial y se habilite el inicio de tus entrenamientos.
              </span>
            </div>

            <div className="w-full pt-1 flex flex-col gap-2">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  <span>Contactar entrenador por WhatsApp</span>
                </a>
              )}
              <NeuButton
                className="w-full h-11 font-bold text-xs text-[var(--color-accent-blue)] flex items-center justify-center shadow-neu-flat"
                onClick={onClose}
              >
                Entendido
              </NeuButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
