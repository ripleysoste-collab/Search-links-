import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Info } from 'lucide-react';

export function CloudApiInfoButton() {
  const shouldReduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Información sobre Cloud API"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100/90 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <Info className="w-4 h-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Sobre Cloud API"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
            className="fixed inset-0 z-[80] bg-slate-950/30 backdrop-blur-[2px] flex items-center justify-center p-5"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 6 }
              }
              transition={{
                duration: shouldReduceMotion ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full max-w-[360px] rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] p-5 flex flex-col gap-3"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-950">
                ¿Para qué sirve Cloud API?
              </h2>
              <p className="text-[13.5px] leading-relaxed text-slate-600">
                Es una sola API para optimizar y manejar tus imágenes desde
                cualquier app o automatización. Siempre comprime cada imagen a
                WebP para reducir al mínimo su peso.
              </p>
              <p className="text-[12.5px] leading-relaxed text-slate-500 border-t border-slate-100 pt-3">
                Puedes pedir que te devuelva la imagen WebP comprimida
                directamente o que la suba a la nube (R2) y te devuelva su URL
                pública. Si una imagen pesa más de 4 MB, se procesa mediante un
                espacio temporal que se borra al instante.
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="mt-1 w-full min-h-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13.5px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                Entendido
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
