import React from 'react';

import careerMarketLandscapeBg from '@/assets/images/career_market_bg_landscape_1796282225083.webp';
import careerMarketPortraitBg from '@/assets/images/career_market_bg_vertical_1796282224262.webp';
import careerTabLandscapeBg from '@/assets/images/career_tab_bg_landscape_1796282224825.webp';
import dismissalLandscapeBg from '@/assets/images/dismissal_bg_landscape_1796280989378.webp';
import injuryLandscapeBg from '@/assets/images/injury_bg_landscape_1796280992093.webp';
import jobSavedLandscapeBg from '@/assets/images/job_saved_bg_landscape_1796281450062.webp';
import jobSavedPortraitBg from '@/assets/images/job_saved_bg_vertical_1796281450533.webp';
import marketPortraitBg from '@/assets/images/market_bg_vertical_1796280992446.webp';
import pressLandscapeBg from '@/assets/images/press_bg_landscape_1796280990917.webp';
import squadLandscapeBg from '@/assets/images/squad_bg_landscape_1796282223614.webp';
import trainingLandscapeBg from '@/assets/images/training_bg_landscape_1796282225880.webp';
import ultimatumLandscapeBg from '@/assets/images/ultimatum_bg_landscape_1796280991441.webp';

const ultimatumPortraitBg = '/assets/aistudio/cc38667d76f9082774ba264a90a4b464_cad816dc.jpg';
const injuryPortraitBg = '/assets/aistudio/001a3dcff32abd32a498ab082dc59c9c_3c0620e0.jpg';
const marketLandscapeBg = '/assets/aistudio/3ea92bcfcf2a09190552af4e2821fdc5_8fd0aa4f.jpg';
const pressPortraitBg = '/assets/aistudio/19ae282802e0ba10a0e5d7a100b50d24_24fb0d18.jpg';
const squadPortraitBg = '/assets/aistudio/5b8ac8479cd6b16c5388bd24b00f9c27_1f6bc110.jpg';
const trainingPortraitBg = '/assets/aistudio/fd5f3797bf182f5e8d2a737e665f1dd7_a665820d.jpg';
const careerTabPortraitBg = '/assets/aistudio/8c5e47c440884443067d135f11fd3a9f_fd0d10fe.jpg';

export type ModalBgKind =
  | 'ultimatum'
  | 'jobSaved'
  | 'dismissal'
  | 'injury'
  | 'market'
  | 'press'
  | 'squad'
  | 'training'
  | 'careerTab'
  | 'careerMarket';

const MODAL_BG_MAP: Record<
  ModalBgKind,
  { portrait: string; landscape: string; scrimClass: string }
> = {
  ultimatum: {
    portrait: ultimatumPortraitBg,
    landscape: ultimatumLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  jobSaved: {
    portrait: jobSavedPortraitBg,
    landscape: jobSavedLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  dismissal: {
    portrait: dismissalLandscapeBg,
    landscape: dismissalLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/70 via-[#031008]/78 to-[#04140a]/86',
  },
  injury: {
    portrait: injuryPortraitBg,
    landscape: injuryLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/82 to-[#04140a]/88',
  },
  market: {
    portrait: marketPortraitBg,
    landscape: marketLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  press: {
    portrait: pressPortraitBg,
    landscape: pressLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/74 via-[#031008]/82 to-[#04140a]/90',
  },
  squad: {
    portrait: squadPortraitBg,
    landscape: squadLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  training: {
    portrait: trainingPortraitBg,
    landscape: trainingLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  careerTab: {
    portrait: careerTabPortraitBg,
    landscape: careerTabLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/72 via-[#031008]/80 to-[#04140a]/88',
  },
  careerMarket: {
    portrait: careerMarketPortraitBg,
    landscape: careerMarketLandscapeBg,
    scrimClass: 'bg-gradient-to-b from-[#04140a]/74 via-[#031008]/82 to-[#04140a]/88',
  },
};

export const ModalBackgroundLayer: React.FC<{ kind: ModalBgKind }> = ({ kind }) => {
  const cfg = MODAL_BG_MAP[kind];
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  React.useLayoutEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [cfg.landscape, cfg.portrait]);

  return (
    <div
      data-modal-bg='true'
      aria-hidden='true'
      className='absolute inset-0 z-0 pointer-events-none overflow-hidden select-none [contain:strict]'
    >
      <picture className='block w-full h-full'>
        {cfg.portrait !== cfg.landscape && (
          <source media='(orientation: portrait)' srcSet={cfg.portrait} />
        )}
        <img
          ref={imgRef}
          src={cfg.landscape}
          alt=''
          loading='eager'
          decoding='async'
          referrerPolicy='no-referrer'
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`w-full h-full object-cover object-center transition-opacity duration-200 ease-out will-change-opacity ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </picture>
      <div className={`absolute inset-0 ${cfg.scrimClass}`} />
    </div>
  );
};
