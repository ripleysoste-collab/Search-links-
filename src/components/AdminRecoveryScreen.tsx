import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { SearchLinkLogo } from './SearchLinkLogo';

interface AdminRecoveryScreenProps {
  mode: 'loading' | 'sign-in' | 'unauthorized';
  userEmail?: string;
  switchingAccount?: boolean;
  onOpenSignIn: () => void;
  onSwitchAccount: () => void;
  onExit: () => void;
}

export function AdminRecoveryScreen({
  mode,
  userEmail,
  switchingAccount = false,
  onOpenSignIn,
  onSwitchAccount,
  onExit,
}: AdminRecoveryScreenProps) {
  return (
    <div className="min-h-dvh w-full bg-white flex flex-col justify-between px-6 py-12 sm:py-16">
      <header className="pt-8 sm:pt-12 pb-6 flex items-center justify-center shrink-0">
        <SearchLinkLogo size="lg" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center py-8">
        {mode === 'loading' ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" aria-hidden="true" />
          </div>
        ) : mode === 'unauthorized' ? (
          <div className="w-full max-w-[380px] rounded-[28px] border border-slate-200/80 bg-white px-7 py-8 shadow-sm flex flex-col items-center text-center">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mb-4">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-950">
              Cuenta no autorizada
            </h1>
            {userEmail && (
              <p className="mt-2 text-[12.5px] font-mono text-slate-500 break-all">
                {userEmail}
              </p>
            )}
            <div className="mt-6 w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onSwitchAccount}
                disabled={switchingAccount}
                className="w-full h-10 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {switchingAccount ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Cambiar de cuenta</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-600 transition-colors cursor-pointer"
              >
                Salir
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[360px] rounded-[28px] border border-slate-200/80 bg-white px-7 py-8 shadow-sm flex flex-col items-center text-center">
            <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-slate-950">
              Acceso administrativo
            </h1>
            <p className="mt-2 text-[13.5px] text-slate-500 leading-relaxed">
              Inicia sesión con tu cuenta autorizada para continuar.
            </p>
            <div className="mt-6 w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onOpenSignIn}
                className="w-full h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-600 transition-colors cursor-pointer"
              >
                Salir
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="pt-6 pb-2 flex items-center justify-center shrink-0">
        <p className="text-[12px] font-medium tracking-[-0.01em] text-slate-400">
          Search Link Corp
        </p>
      </footer>
    </div>
  );
}
