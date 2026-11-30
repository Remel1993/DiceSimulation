// Rules View Component (offline-ready)
import React from 'react';
import { ChevronLeft } from 'lucide-react';

export const RulesView = ({ setView, embedded = false }: { setView: (v: string) => void; embedded?: boolean }) => (
  <div className={embedded ? 'flex flex-col gap-2' : 'flex-grow px-2.5 py-2.5 flex flex-col'}>
    {!embedded && (
      <header className='flex items-center justify-between gap-2.5 mb-2.5 fm-panel rounded-md px-2.5 py-2'>
        <div className='flex items-center gap-2'>
          <button data-sfx='back' onClick={() => setView('hub')} className='p-1.5 bg-[#082012]/85 hover:bg-[#0e311d] rounded-sm text-slate-200 hover:text-amber-200 active:scale-95 transition-all border border-emerald-400/25 cursor-pointer'>
            <ChevronLeft size={15} />
          </button>
          <div>
            <h2 className='text-xs sm:text-sm font-black uppercase italic text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-sky-300 leading-none'>
              Reglas del Juego
            </h2>
            <p className='text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mt-0.5'>
              Manual Oficial del Simulador · 100% Offline
            </p>
          </div>
        </div>
      </header>
    )}
    <div className='grid grid-cols-1 land:grid-cols-2 lg:grid-cols-3 gap-2'>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-sky-300 mb-1'>1. Ligas Nacionales (1ª y 2ª División)</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Hay 8 ligas nacionales (de 18 o 20 clubes según campeonato). Al cierre de la temporada, los <strong className='text-white'>3 últimos de 1ª descienden</strong> y los <strong className='text-white'>3 primeros de 2ª ascienden</strong>. El desempate oficial sigue Puntos → Diferencia de Goles → Goles a Favor.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-cyan-300 mb-1'>2. Motor de Dados (ATT · OPP · DEF)</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Cada club genera tantas ocasiones por partido como su <strong className='text-white'>OPP</strong>. En cada ocasión, el atacante tira 1D6 y dispara si saca <strong className='text-white'>≤ ATT</strong>; el portero rival tira 1D6 y detiene el tiro si saca <strong className='text-white'>≤ DEF</strong>.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-amber-300 mb-1'>3. Calendario de 42 Semanas y Copas UEFA</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          La temporada dura 42 semanas con liga regular, <strong className='text-white'>Champions League</strong> (Top 4 de cada 1ª División), <strong className='text-white'>UEFA Europa League</strong> (5º–6º + 3º de grupo UCL), <strong className='text-white'>Copa Mundial</strong> y dos ventanas de mercado (Verano Sem. 1–2 e Invierno Sem. 21–24).
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-emerald-300 mb-1'>4. Modo Carrera DT</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Ajusta tu distribución táctica sin alterar la fuerza total, acumula <strong className='text-white'>PE</strong> para entrenar atributos hasta el tope estándar (<strong className='text-white'>5/5/4</strong>), sube tu reputación de <em>Desconocido</em> a <em>Leyenda</em> y cumple los objetivos de tu directiva.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md land:col-span-2 lg:col-span-2'>
        <h4 className='text-[10.5px] font-black uppercase italic text-indigo-300 mb-1'>5. Modo 100% Offline y Guardado Local</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Todas las simulaciones, tablas, carreras y palmarés se ejecutan y guardan automáticamente en tu dispositivo sin necesitar conexión a Internet.
        </p>
      </div>
    </div>
  </div>
);
