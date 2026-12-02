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
              Manual · 100% Offline
            </p>
          </div>
        </div>
      </header>
    )}
    <div className='grid grid-cols-1 land:grid-cols-2 lg:grid-cols-3 gap-2'>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-sky-300 mb-1'>1. Ligas Nacionales (1ª y 2ª Div.)</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          8 ligas (18 o 20 clubes). Los <strong className='text-white'>3 últimos de 1ª descienden</strong> y los <strong className='text-white'>3 primeros de 2ª ascienden</strong>. Desempate: PTS → DG → GF.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-cyan-300 mb-1'>2. Motor de Dados (ATT · OPP · DEF)</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Cada club genera ocasiones según su <strong className='text-white'>OPP</strong>. Atacante tira 1D6 y dispara con <strong className='text-white'>≤ ATT</strong>; portero ataja con <strong className='text-white'>≤ DEF</strong>.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-amber-300 mb-1'>3. Calendario (42 Sem.) y Copas</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          42 semanas con liga, <strong className='text-white'>Champions</strong> (Top 4), <strong className='text-white'>Europa League</strong> (5º–8º + 3º UCL), <strong className='text-white'>Mundial</strong> y mercados (Sem. 1–2 y 21–24).
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md'>
        <h4 className='text-[10.5px] font-black uppercase italic text-emerald-300 mb-1'>4. Modo Carrera DT</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Ajusta táctica sin variar fuerza total, invierte <strong className='text-white'>PE</strong> hasta tope <strong className='text-white'>5/5/4</strong>, sube tu reputación y cumple objetivos de directiva.
        </p>
      </div>
      <div className='fm-panel backdrop-blur-xl p-2.5 shortland:p-2 rounded-md land:col-span-2 lg:col-span-2'>
        <h4 className='text-[10.5px] font-black uppercase italic text-indigo-300 mb-1'>5. 100% Offline y Local</h4>
        <p className='text-[10px] font-medium text-slate-200 leading-snug'>
          Simulación, tablas, carrera y palmarés se ejecutan y guardan en tu dispositivo sin Internet.
        </p>
      </div>
    </div>
  </div>
);
