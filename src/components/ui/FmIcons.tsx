import React, { useId } from 'react';

export interface FmIconProps {
  size?: number;
  className?: string;
}

/** Classic pentagon soccer ball used for Partido and inside composite football icons */
const SoccerBallGlyph: React.FC<{ cx?: number; cy?: number; r?: number }> = ({
  cx = 12,
  cy = 12,
  r = 9.5
}) => {
  const s = r / 9.5;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${s})`}>
      <circle cx='0' cy='0' r='9.5' fill='none' stroke='currentColor' strokeWidth='1.8' />
      <polygon
        points='0,-3.5 3.3,-1.1 2.1,2.8 -2.1,2.8 -3.3,-1.1'
        fill='currentColor'
      />
      <path
        d='M0,-3.5 V-9.2 M3.3,-1.1 L8.7,-3.1 M2.1,2.8 L5.6,7.6 M-2.1,2.8 L-5.6,7.6 M-3.3,-1.1 L-8.7,-3.1'
        stroke='currentColor'
        strokeWidth='1.35'
        strokeLinecap='round'
      />
      <path
        d='M-2.8,-8.9 L0,-7.3 L2.8,-8.9 M7.3,-5.7 L6.5,-2.4 L9.3,-0.6 M7.5,5.6 L4.4,5.7 L3.6,8.8 M-7.5,5.6 L-4.4,5.7 L-3.6,8.8 M-7.3,-5.7 L-6.5,-2.4 L-9.3,-0.6'
        fill='currentColor'
      />
    </g>
  );
};

/** 1. PARTIDO: Classic football */
export const FmMatchBallIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <SoccerBallGlyph cx={12} cy={12} r={9.6} />
  </svg>
);

/** 2. TÁCTICA: Tactical board with O, X, X and curved play arrow */
export const FmTacticsIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <rect
      x='2.25'
      y='4'
      width='19.5'
      height='16'
      rx='2.8'
      stroke='currentColor'
      strokeWidth='2'
    />
    <circle cx='6.8' cy='15.6' r='1.75' stroke='currentColor' strokeWidth='1.8' />
    <path
      d='M6.3 7.3L9.3 10.3M9.3 7.3L6.3 10.3'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
    <path
      d='M15.1 13.7L18.1 16.7M18.1 13.7L15.1 16.7'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
    <path
      d='M9.4 15.1C12.3 13.4 14.2 11.2 16.6 8.1'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
    <path
      d='M13.5 7.9L16.9 7.7L16.7 11.1'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
);

/** 3. CLASIFICACIÓN / COPAS: Trophy flanked by laurel wreaths */
export const FmTrophyLaurelIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Cup body & base */}
    <path
      d='M8 4.2H16V10.1C16 12.6 14.2 14.5 12 14.5C9.8 14.5 8 12.6 8 10.1V4.2Z'
      fill='currentColor'
    />
    <path
      d='M8 5.6H6.2C5.6 5.6 5.2 6.1 5.3 6.7C5.6 8.6 6.7 10 8.2 10.4M16 5.6H17.8C18.4 5.6 18.8 6.1 18.7 6.7C18.4 8.6 17.3 10 15.8 10.4'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinecap='round'
    />
    <path
      d='M10.9 14.2H13.1V17.4H14.8V18.8H9.2V17.4H10.9V14.2Z'
      fill='currentColor'
    />
    <rect x='7.8' y='19.2' width='8.4' height='1.8' rx='0.6' fill='currentColor' />
    {/* Left laurel branch */}
    <path
      d='M6.6 18.4C3.9 16.4 2.7 12.4 3.7 7.9'
      stroke='currentColor'
      strokeWidth='1.3'
      strokeLinecap='round'
    />
    <path
      d='M3.8 10.2C2.3 9.7 1.8 8.3 2.7 7.1C3.8 7.8 4.2 9.1 3.8 10.2ZM3.7 13.3C2.1 13.1 1.5 11.8 2.2 10.5C3.5 11.1 4 12.2 3.7 13.3ZM4.9 16.2C3.3 16.3 2.5 15.1 2.9 13.8C4.3 14.2 5 15.1 4.9 16.2Z'
      fill='currentColor'
    />
    {/* Right laurel branch */}
    <path
      d='M17.4 18.4C20.1 16.4 21.3 12.4 20.3 7.9'
      stroke='currentColor'
      strokeWidth='1.3'
      strokeLinecap='round'
    />
    <path
      d='M20.2 10.2C21.7 9.7 22.2 8.3 21.3 7.1C20.2 7.8 19.8 9.1 20.2 10.2ZM20.3 13.3C21.9 13.1 22.5 11.8 21.8 10.5C20.5 11.1 20 12.2 20.3 13.3ZM19.1 16.2C20.7 16.3 21.5 15.1 21.1 13.8C19.7 14.2 19 15.1 19.1 16.2Z'
      fill='currentColor'
    />
  </svg>
);

/** 4. MERCADO: Bold opposing transfer arrows */
export const FmTransferArrowsIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M9 6.6H15.2V3.8L21.5 8.5L15.2 13.2V10.4H9V6.6Z'
      fill='currentColor'
    />
    <path
      d='M15 17.4H8.8V20.2L2.5 15.5L8.8 10.8V13.6H15V17.4Z'
      fill='currentColor'
    />
  </svg>
);

/** 5. PRENSA: Folded newspaper with soccer ball emblem */
export const FmPressIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M6.2 4.5H20.5C21.2 4.5 21.7 5.1 21.6 5.8L20.4 18C20.3 19.1 19.4 20 18.2 20H5.2C3.7 20 2.5 18.8 2.5 17.3V8.2C2.5 7.4 3.1 6.8 3.9 6.8H5.8'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
    <path
      d='M5.8 4.5V17.2C5.8 18.5 5 19.6 4 19.9'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
    />
    <path
      d='M8.6 8.3H18.4M8.6 11.4H14.5M8.6 14.5H12.2'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
    />
    <SoccerBallGlyph cx={16} cy={15.2} r={3.3} />
  </svg>
);

/** 6. PRIMICIAS: Bold flame */
export const FmFlameIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M13.2 2.4C13.6 5.6 11.4 7.5 10.6 9.5C9.9 11.2 10.5 12.6 10.5 12.6C9.4 11.9 9 10.2 9.1 9.1C6.5 10.9 5.5 13.7 5.8 16.3C6.2 19.6 8.9 21.6 12.2 21.6C16.2 21.6 18.8 18.6 18.8 14.8C18.8 11.1 16.4 8.5 16.2 6.5C15.2 7.5 14.4 8.2 14.1 8.5C14.7 6.5 14.4 4.1 13.2 2.4ZM12.3 19.5C10.5 19.5 9.4 18.2 9.5 16.5C9.6 15.2 10.6 14.2 11.6 13.3C11.9 14.6 12.7 15.4 13.7 15.8C14.5 16.2 14.8 17.1 14.6 17.9C14.3 18.9 13.4 19.5 12.3 19.5Z'
      fill='currentColor'
    />
  </svg>
);

/** 7. LA PREVIA: Sharp lightning bolt */
export const FmBoltIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M14.2 2.2L4.8 13.6H11.1L9.6 21.8L19.4 10.2H12.9L14.2 2.2Z'
      fill='currentColor'
    />
  </svg>
);

/** 8. LO QUE PASÓ: Broadcast / podcast microphone on stand */
export const FmMicIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M12 2.6C9.6 2.6 7.8 4.4 7.8 6.8V11.2C7.8 13.6 9.6 15.4 12 15.4C14.4 15.4 16.2 13.6 16.2 11.2V6.8C16.2 4.4 14.4 2.6 12 2.6ZM7.8 6.6H10.5V7.9H7.8V6.6ZM13.5 6.6H16.2V7.9H13.5V6.6ZM7.8 9.2H10.5V10.5H7.8V9.2ZM13.5 9.2H16.2V10.5H13.5V9.2ZM7.8 11.8H10.5V13.1H7.8V11.8ZM13.5 11.8H16.2V13.1H13.5V11.8Z'
      fill='currentColor'
    />
    <path
      d='M5.4 10.8C5.4 14.5 8.3 17.4 12 17.4C15.7 17.4 18.6 14.5 18.6 10.8'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
    />
    <path
      d='M12 17.4V20.8M8.4 20.8H15.6'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
    />
  </svg>
);

/** 9. EUROPA: Globe with continents */
export const FmGlobeIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx='12' cy='12' r='9.5' stroke='currentColor' strokeWidth='1.85' />
    <path
      d='M9.2 3.1C9.5 4.4 8.3 5.7 9.1 6.7C9.8 7.5 11.2 6.9 11.8 7.6C12.3 8.2 11.6 9.3 12.6 9.7C13.7 10.1 15 9.4 16.1 10.2C17.2 11 16.8 12.5 15.7 13.3C14.7 14 14.8 15.7 13.9 17.1C13.1 18.4 11.8 19.6 10.8 19C10.1 18.6 10.4 16.5 9.9 15.3C9.4 14.2 8.2 14 7.7 12.8C7.2 11.6 8.3 10.2 9.4 10.1C10.2 10 10.6 9.2 10.1 8.5C9.5 7.8 8.3 8.2 7.5 7.5C6.8 6.8 7.3 5.2 6.4 4.7C7.2 3.9 8.2 3.4 9.2 3.1Z'
      fill='currentColor'
    />
    <path
      d='M14.8 3.6C16.7 4.4 18.2 5.9 19.2 7.8C18.3 8.3 17.1 8.2 16.3 7.4C15.5 6.6 14.3 6.2 14.4 5C14.4 4.4 14.6 4 14.8 3.6Z'
      fill='currentColor'
    />
    <path
      d='M4.1 9.8C5 10.2 5.6 11.1 5.4 12.1C5.2 13 6.1 13.7 6.6 14.6C7.1 15.5 6.5 17 5.7 17.9C4.1 16.3 3.1 14.2 3.1 11.8C3.1 11.1 3.5 10.4 4.1 9.8Z'
      fill='currentColor'
    />
  </svg>
);

/** 10. VESTUARIO: Open locker doors with #10 jersey inside */
export const FmLockerIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Outer locker doors frame */}
    <path
      d='M2.5 5H6.5V19H2.5V5ZM17.5 5H21.5V19H17.5V5Z'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinejoin='round'
    />
    <path
      d='M6.5 5H17.5M6.5 19H17.5'
      stroke='currentColor'
      strokeWidth='1.35'
    />
    {/* Locker door vents */}
    <path
      d='M3.7 7.6H5.3M3.7 9.6H5.3M18.7 7.6H20.3M18.7 9.6H20.3'
      stroke='currentColor'
      strokeWidth='1.2'
      strokeLinecap='round'
    />
    {/* Hanging #10 jersey */}
    <path
      d='M9.7 7.4C10.4 8.3 11.2 8.7 12 8.7C12.8 8.7 13.6 8.3 14.3 7.4L17 9.1L15.8 11.7L14.7 11.2V17.4H9.3V11.2L8.2 11.7L7 9.1L9.7 7.4Z'
      fill='currentColor'
    />
  </svg>
);

/** 11. ABIERTO: Open padlock */
export const FmLockOpenIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M7.5 10.6V7.5C7.5 4.8 9.6 2.8 12.2 2.8C14.4 2.8 16.2 4.3 16.6 6.4'
      stroke='currentColor'
      strokeWidth='2.3'
      strokeLinecap='round'
    />
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M5.5 10.4H18.5C19.6 10.4 20.5 11.3 20.5 12.4V19.2C20.5 20.3 19.6 21.2 18.5 21.2H5.5C4.4 21.2 3.5 20.3 3.5 19.2V12.4C3.5 11.3 4.4 10.4 5.5 10.4ZM12 13.3C11.1 13.3 10.4 14 10.4 14.9C10.4 15.5 10.8 16.1 11.3 16.3L10.9 18.6H13.1L12.7 16.3C13.2 16.1 13.6 15.5 13.6 14.9C13.6 14 12.9 13.3 12 13.3Z'
      fill='currentColor'
    />
  </svg>
);

/** 12. CERRADO: Closed padlock */
export const FmLockClosedIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M7.8 10.4V7.5C7.8 5 9.7 3 12 3C14.3 3 16.2 5 16.2 7.5V10.4'
      stroke='currentColor'
      strokeWidth='2.3'
      strokeLinecap='round'
    />
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M5.5 10.4H18.5C19.6 10.4 20.5 11.3 20.5 12.4V19.2C20.5 20.3 19.6 21.2 18.5 21.2H5.5C4.4 21.2 3.5 20.3 3.5 19.2V12.4C3.5 11.3 4.4 10.4 5.5 10.4ZM12 13.3C11.1 13.3 10.4 14 10.4 14.9C10.4 15.5 10.8 16.1 11.3 16.3L10.9 18.6H13.1L12.7 16.3C13.2 16.1 13.6 15.5 13.6 14.9C13.6 14 12.9 13.3 12 13.3Z'
      fill='currentColor'
    />
  </svg>
);

/** 13. ATT: Soccer ball flying into goal net with speed lines */
export const FmAttIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Goal frame & net */}
    <path
      d='M10.5 9.5L13.5 6H21.2L20.4 17.5'
      stroke='currentColor'
      strokeWidth='1.7'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
    <path
      d='M14 6.2L13.6 17M17.2 6.2L16.8 17.3M13.5 10H20.8M14.5 13.6H20.6'
      stroke='currentColor'
      strokeWidth='1.05'
      strokeOpacity='0.75'
      strokeLinecap='round'
    />
    {/* Speed lines */}
    <path
      d='M3.2 10.5H6.5M2 13.5H5.8M3.2 16.5H6.5'
      stroke='currentColor'
      strokeWidth='1.6'
      strokeLinecap='round'
    />
    {/* Ball */}
    <SoccerBallGlyph cx={10.8} cy={14} r={5.4} />
  </svg>
);

/** 14. DEF: Shield protecting a soccer ball */
export const FmDefIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M12 2.5L4.3 5.7V11.7C4.3 16.4 7.6 20.1 12 21.6C16.4 20.1 19.7 16.4 19.7 11.7V5.7L12 2.5Z'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinejoin='round'
    />
    <SoccerBallGlyph cx={12} cy={11.8} r={5.1} />
  </svg>
);

/** 15. OPORT: Crosshair target with soccer ball inside */
export const FmOportIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx='12' cy='12' r='8.1' stroke='currentColor' strokeWidth='1.9' />
    <path
      d='M12 1.8V5.2M12 18.8V22.2M1.8 12H5.2M18.8 12H22.2'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
    <SoccerBallGlyph cx={12} cy={12} r={5.1} />
  </svg>
);

/** 16. BAJAS: First-aid medical case with cross cutout */
export const FmInjuryKitIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M8.8 6.8V5.2C8.8 4.2 9.6 3.5 10.6 3.5H13.4C14.4 3.5 15.2 4.2 15.2 5.2V6.8'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
    />
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M4.8 7H19.2C20.5 7 21.5 8 21.5 9.3V18.2C21.5 19.5 20.5 20.5 19.2 20.5H4.8C3.5 20.5 2.5 19.5 2.5 18.2V9.3C2.5 8 3.5 7 4.8 7ZM10.7 10.1H13.3V12.5H15.7V15.1H13.3V17.5H10.7V15.1H8.3V12.5H10.7V10.1Z'
      fill='currentColor'
    />
  </svg>
);

/** 17. INMUNIDAD: Shield with medical cross and check badge */
export const FmImmunityShieldIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => {
  const uid = useId();
  const maskId = `fm-immunity-mask-${uid}`;
  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      fill='none'
      aria-hidden='true'
      className={`inline-block shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect x='0' y='0' width='24' height='24' fill='white' />
          <circle cx='17.6' cy='17.4' r='4.7' fill='black' />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path
          d='M11.6 2.5L4.2 5.6V11.4C4.2 16 7.4 19.7 11.6 21.2C15.8 19.7 19 16 19 11.4V5.6L11.6 2.5Z'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinejoin='round'
        />
        <path
          d='M10.4 7.7H12.8V10.3H15.4V12.7H12.8V15.3H10.4V12.7H7.8V10.3H10.4V7.7Z'
          fill='currentColor'
        />
      </g>
      <circle cx='17.6' cy='17.4' r='3.9' fill='currentColor' />
      <path
        d='M15.8 17.4L17 18.6L19.5 16.1'
        stroke='#041109'
        strokeWidth='1.7'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
};

/** 18. DT / MÁNAGER: Monochrome manager bust with parted hair, shirt collar and tie */
export const FmManagerIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Parted hair silhouette */}
    <path
      d='M7.8 9.1C7.6 5.8 9.4 3.4 12.2 3.4C15.1 3.4 16.7 5.7 16.3 8.8C15.4 7.7 14 7.2 12.1 7.4C10.5 7.6 9.1 8.3 7.8 9.1Z'
      fill='currentColor'
    />
    {/* Head & face contour */}
    <path
      d='M8 8.7V10.6C8 13.1 9.8 15 12 15C14.2 15 16 13.1 16 10.6V8.6'
      stroke='currentColor'
      strokeWidth='1.75'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
    {/* Hair outer crown stroke */}
    <path
      d='M7.8 9.2C7.4 5.9 9.2 3.4 12.1 3.4C15 3.4 16.8 5.7 16.3 9'
      stroke='currentColor'
      strokeWidth='1.65'
      strokeLinecap='round'
    />
    {/* Neck & collar */}
    <path
      d='M10.1 14.7V16.6M13.9 14.7V16.6'
      stroke='currentColor'
      strokeWidth='1.65'
      strokeLinecap='round'
    />
    {/* Shoulders & suit jacket */}
    <path
      d='M4.2 20.6C4.4 17.8 6.9 16.3 10.1 16.3H13.9C17.1 16.3 19.6 17.8 19.8 20.6H4.2Z'
      stroke='currentColor'
      strokeWidth='1.75'
      strokeLinejoin='round'
    />
    {/* Tie knot & blade */}
    <path
      d='M10.7 16.3L12 17.6L13.3 16.3L12.7 18.2L13.1 20.5H10.9L11.3 18.2L10.7 16.3Z'
      fill='currentColor'
    />
  </svg>
);

/** 19. MALETÍN / POSTULACIONES: Solid briefcase with handle, curved flap seam and clasp */
export const FmBriefcaseIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => {
  const uid = useId();
  const maskId = `fm-briefcase-mask-${uid}`;
  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      fill='none'
      aria-hidden='true'
      className={`inline-block shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect x='0' y='0' width='24' height='24' fill='white' />
          {/* Curved flap seam cutout */}
          <path
            d='M2.4 11.4C4.2 13.5 6.8 14.2 12 14.2C17.2 14.2 19.8 13.5 21.6 11.4'
            stroke='black'
            strokeWidth='1.55'
            strokeLinecap='round'
          />
          {/* Central rounded clasp ring cutout */}
          <rect
            x='10.35'
            y='11.8'
            width='3.3'
            height='4.5'
            rx='1.65'
            fill='white'
            stroke='black'
            strokeWidth='1.35'
          />
        </mask>
      </defs>
      {/* Top handle */}
      <path
        d='M9 7.1V5.6C9 4.55 9.85 3.8 10.9 3.8H13.1C14.15 3.8 15 4.55 15 5.6V7.1'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
      />
      {/* Main briefcase body with transparent flap seam & clasp outline */}
      <rect
        x='2.6'
        y='7.1'
        width='18.8'
        height='13.4'
        rx='1.8'
        fill='currentColor'
        mask={`url(#${maskId})`}
      />
    </svg>
  );
};

/** 20. LIGA REGULAR: Clean two-handled trophy cup without laurels */
export const FmLeagueTrophyIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M7.2 4.2H16.8V9.8C16.8 12.6 14.7 14.8 12 14.8C9.3 14.8 7.2 12.6 7.2 9.8V4.2Z'
      fill='currentColor'
    />
    <path
      d='M7.2 5.4H4.9C4.2 5.4 3.8 6.1 4 6.8C4.5 8.9 5.8 10.3 7.6 10.6M16.8 5.4H19.1C19.8 5.4 20.2 6.1 20 6.8C19.5 8.9 18.2 10.3 16.4 10.6'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
    />
    <path
      d='M10.7 14.5H13.3V17.4H15.2V18.8H8.8V17.4H10.7V14.5Z'
      fill='currentColor'
    />
    <rect x='7.2' y='19.3' width='9.6' height='1.9' rx='0.7' fill='currentColor' />
  </svg>
);

/** 21. VICTORIA: Two-hand handshake */
export const FmVictoryHandshakeIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => {
  const uid = useId();
  const maskId = `fm-handshake-mask-${uid}`;
  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      fill='none'
      aria-hidden='true'
      className={`inline-block shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect x='0' y='0' width='24' height='24' fill='white' />
          {/* Diagonal separation between thumb clasp and fingers */}
          <path
            d='M10.6 11.1L14.2 8.2M13.3 12.2L17.9 16.1M11.6 13.8L15.9 17.5M10.1 15.2L13.8 18.4'
            stroke='black'
            strokeWidth='1.15'
            strokeLinecap='round'
          />
        </mask>
      </defs>
      {/* Left & right cuffs */}
      <path d='M1.8 10.7L4.7 6.5L6.9 8L4 12.2Z' fill='currentColor' />
      <path d='M22.2 10.7L19.3 6.5L17.1 8L20 12.2Z' fill='currentColor' />
      {/* Clasped hands & interlocked fingers */}
      <g mask={`url(#${maskId})`}>
        <path
          d='M7.4 8.3L10.3 7.5C11.3 7.2 12.4 7.4 13.3 8L18.4 12.2C19.2 12.9 19.3 14.1 18.6 14.9L16 17.7C15.2 18.5 13.9 18.6 13 17.9L11.7 16.8L10.6 18C10 18.6 9.1 18.6 8.5 18L6.2 15.8C5.6 15.2 5.6 14.2 6.2 13.6L7.1 12.6L5.5 11.2L7.4 8.3Z'
          fill='currentColor'
        />
        <path
          d='M16.7 8.4L13.7 7.4C12.9 7.1 11.9 7.3 11.2 8L9.1 10.1C8.6 10.6 8.6 11.4 9.2 11.8C9.8 12.2 10.7 12.1 11.3 11.5L12.7 10.2L17.5 13.9L18.7 11.1L16.7 8.4Z'
          fill='currentColor'
        />
      </g>
    </svg>
  );
};

/** 22. EMPATE: Circle enclosing bold equals sign */
export const FmDrawEqualsIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx='12' cy='12' r='9.3' stroke='currentColor' strokeWidth='2' />
    <rect x='7.2' y='8.6' width='9.6' height='2.3' rx='1' fill='currentColor' />
    <rect x='7.2' y='13.1' width='9.6' height='2.3' rx='1' fill='currentColor' />
  </svg>
);

/** 23. DERROTA: Circle enclosing bold cross */
export const FmLossCrossIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx='12' cy='12' r='9.3' stroke='currentColor' strokeWidth='2' />
    <path
      d='M8.4 8.4L15.6 15.6M15.6 8.4L8.4 15.6'
      stroke='currentColor'
      strokeWidth='2.4'
      strokeLinecap='round'
    />
  </svg>
);

/** 24. ¡ASCENSO!: Dynamic upward-right speed arrow with trail */
export const FmPromotionArrowIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      d='M6.3 18.6C5.6 17.9 5.7 16.8 6.4 16.1L12.7 9.9L10.3 7.5L19.6 4.7L16.8 14L14.4 11.6L8.2 18.6C7.7 19.1 6.9 19.1 6.3 18.6Z'
      fill='currentColor'
    />
    <path
      d='M3.2 16.7L6.7 13.2'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
  </svg>
);

/** 25. RIESGO DE DESPIDO: Warning triangle with transparent exclamation cutout */
export const FmDismissalWarningIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M10.4 3.8C11.1 2.6 12.9 2.6 13.6 3.8L21.3 17.2C22 18.4 21.1 19.9 19.7 19.9H4.3C2.9 19.9 2 18.4 2.7 17.2L10.4 3.8ZM11 8.3H13L12.65 14H11.35L11 8.3ZM12 15.5C11.3 15.5 10.8 16 10.8 16.7C10.8 17.4 11.3 17.9 12 17.9C12.7 17.9 13.2 17.4 13.2 16.7C13.2 16 12.7 15.5 12 15.5Z'
      fill='currentColor'
    />
  </svg>
);

/** 26. PARADA: Pair of goalkeeper gloves */
export const FmGoalkeeperSaveIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => {
  const uid = useId();
  const maskId = `fm-gloves-mask-${uid}`;
  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      fill='none'
      aria-hidden='true'
      className={`inline-block shrink-0 ${className}`}
    >
      <defs>
        <mask id={maskId}>
          <rect x='0' y='0' width='24' height='24' fill='white' />
          {/* Wrist cuff strap slits */}
          <path d='M5.1 17.3L9.4 15.8M14.6 15.8L18.9 17.3' stroke='black' strokeWidth='1.15' strokeLinecap='round' />
          {/* Center overlap gap so right glove stands cleanly in front */}
          <path
            d='M13.3 19.8L12.1 14.9L10.7 12.5'
            stroke='black'
            strokeWidth='1.4'
            strokeLinecap='round'
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        {/* Left goalkeeper glove (tilted left) */}
        <g transform='translate(7.4, 12.2) rotate(-17)'>
          <path
            d='M-3.5 -1.4V-5.1C-3.5 -5.65 -2.6 -5.65 -2.6 -5.1V-2.2H-2V-6.4C-2 -7 -1 -7 -1 -6.4V-2.4H-0.4V-6.8C-0.4 -7.4 0.6 -7.4 0.6 -6.8V-2.4H1.2V-6.1C1.2 -6.7 2.2 -6.7 2.2 -6.1V-1.7L3.1 -2.9C3.5 -3.4 4.3 -2.9 3.9 -2.2L2.7 0.7V3.2H-2.7V1.3L-3.5 -1.4Z'
            fill='currentColor'
          />
          <rect x='-2.7' y='3.6' width='5.4' height='3.1' rx='0.7' fill='currentColor' />
        </g>
        {/* Right goalkeeper glove (tilted right) */}
        <g transform='translate(16.6, 12.2) rotate(17) scale(-1, 1)'>
          <path
            d='M-3.5 -1.4V-5.1C-3.5 -5.65 -2.6 -5.65 -2.6 -5.1V-2.2H-2V-6.4C-2 -7 -1 -7 -1 -6.4V-2.4H-0.4V-6.8C-0.4 -7.4 0.6 -7.4 0.6 -6.8V-2.4H1.2V-6.1C1.2 -6.7 2.2 -6.7 2.2 -6.1V-1.7L3.1 -2.9C3.5 -3.4 4.3 -2.9 3.9 -2.2L2.7 0.7V3.2H-2.7V1.3L-3.5 -1.4Z'
            fill='currentColor'
          />
          <rect x='-2.7' y='3.6' width='5.4' height='3.1' rx='0.7' fill='currentColor' />
        </g>
      </g>
    </svg>
  );
};

/** 27. FALLO: Referee whistle with 3 sharp sound rays above */
export const FmMissWhistleIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Three sound rays above */}
    <path
      d='M8.6 7L7.3 3.7M12 6.3V2.7M15.4 7L16.7 3.7'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
    />
    {/* Whistle body + mouthpiece + finger notch cutout */}
    <path
      fillRule='evenodd'
      clipRule='evenodd'
      d='M8.1 9.5C5.2 9.5 2.9 11.8 2.9 14.7C2.9 17.6 5.2 19.9 8.1 19.9C10.6 19.9 12.6 18.2 13.1 15.9L19.9 14.2C20.7 14 21.2 13.3 21.2 12.5V10.6C21.2 9.9 20.6 9.5 19.9 9.5H15.8V11.2H13.5V9.5H8.1Z'
      fill='currentColor'
    />
  </svg>
);

/** 28. PENALTI: Crosshair circle target with center dot and 4 inward ticks */
export const FmPenaltyTargetIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    <circle cx='12' cy='12' r='8.9' stroke='currentColor' strokeWidth='2' />
    <circle cx='12' cy='12' r='2.4' fill='currentColor' />
    <path
      d='M12 3.4L12.75 7.2H11.25L12 3.4ZM12 20.6L11.25 16.8H12.75L12 20.6ZM3.4 12L7.2 11.25V12.75L3.4 12ZM20.6 12L16.8 12.75V11.25L20.6 12Z'
      fill='currentColor'
    />
  </svg>
);

/** 29. FINAL DEL PARTIDO: Checkered finish flag on tilted pole */
export const FmFinishFlagIcon: React.FC<FmIconProps> = ({ size = 16, className = '' }) => (
  <svg
    viewBox='0 0 24 24'
    width={size}
    height={size}
    fill='none'
    aria-hidden='true'
    className={`inline-block shrink-0 ${className}`}
  >
    {/* Flagpole */}
    <path
      d='M3.8 20.4L7.7 4.6'
      stroke='currentColor'
      strokeWidth='1.9'
      strokeLinecap='round'
    />
    <circle cx='7.9' cy='4.1' r='1.1' fill='currentColor' />
    {/* Waving checkered flag (4 cols x 3 rows) */}
    <path
      d='M7.5 5.4C10.1 4.2 12.1 5.1 14.3 5.8C16.5 6.5 18.6 6.4 20.7 5.2L18.9 13.7C16.8 14.9 14.7 15 12.5 14.3C10.3 13.6 8.3 12.7 5.7 13.9L7.5 5.4Z'
      fill='currentColor'
      fillOpacity='0.18'
      stroke='currentColor'
      strokeWidth='1.45'
      strokeLinejoin='round'
    />
    {/* Filled alternating checker cells */}
    {/* Row 1: col 1 & col 3 */}
    <path d='M7.5 5.4C8.8 4.8 9.8 4.8 10.9 5L10.3 7.8C9.2 7.6 8.2 7.6 6.9 8.2Z' fill='currentColor' />
    <path d='M14.2 5.8C15.3 6.1 16.4 6.2 17.5 6L16.9 8.8C15.8 9 14.7 8.9 13.6 8.6Z' fill='currentColor' />
    {/* Row 2: col 2 & col 4 */}
    <path d='M10.3 7.8C11.4 8 12.5 8.3 13.6 8.6L13 11.4C11.9 11.1 10.8 10.8 9.7 10.6Z' fill='currentColor' />
    <path d='M16.9 8.8C18 8.7 19 8.4 20.1 7.9L19.5 10.8C18.4 11.3 17.4 11.5 16.3 11.6Z' fill='currentColor' />
    {/* Row 3: col 1 & col 3 */}
    <path d='M6.3 11C7.6 10.4 8.6 10.4 9.7 10.6L9.1 13.4C8 13.2 7 13.3 5.7 13.9Z' fill='currentColor' />
    <path d='M13 11.4C14.1 11.7 15.2 11.8 16.3 11.6L15.7 14.5C14.6 14.7 13.5 14.6 12.4 14.3Z' fill='currentColor' />
  </svg>
);

/** Strip redundant leading emoji from live match logs when paired with FmMatchLogIcon */
export const stripLeadingLogEmoji = (log?: string | null): string => {
  if (!log) return '';
  return log.replace(/^(?:⚽|🧤|❌|🎯|🔥|⚖️|🏆|📊)\s*/u, '');
};

/** Semantic match chronicle icon matched to a live match log entry */
export const FmMatchLogIcon: React.FC<{ log?: string | null; size?: number; className?: string }> = ({
  log,
  size = 12,
  className = ''
}) => {
  const text = (log || '').toLowerCase();

  if (text.includes('¡gol') || text.includes('gol de')) {
    if (text.includes('último aliento')) {
      return <FmFlameIcon size={size} className={`text-amber-400 ${className}`} />;
    }
    return <FmMatchBallIcon size={size} className={`text-emerald-400 ${className}`} />;
  }
  if (text.includes('último aliento')) {
    return <FmFlameIcon size={size} className={`text-amber-400 ${className}`} />;
  }
  if (text.includes('paradón') || text.includes('detuvo') || text.includes('evitarlo') || text.includes('portero')) {
    return <FmGoalkeeperSaveIcon size={size} className={`text-amber-300 ${className}`} />;
  }
  if (text.includes('falla') || text.includes('falló') || text.includes('no logró')) {
    return <FmMissWhistleIcon size={size} className={`text-rose-400 ${className}`} />;
  }
  if (text.includes('penalti') || text.includes('tanda') || text.includes('a portería') || text.includes('va a portería')) {
    return <FmPenaltyTargetIcon size={size} className={`text-cyan-300 ${className}`} />;
  }
  if (text.includes('lesión') || text.includes('baja')) {
    return <FmInjuryKitIcon size={size} className={`text-rose-400 ${className}`} />;
  }
  if (text.includes('ganador') || text.includes('fin del') || text.includes('final')) {
    return <FmFinishFlagIcon size={size} className={`text-emerald-300 ${className}`} />;
  }
  return <FmMatchBallIcon size={size} className={`text-emerald-300/75 ${className}`} />;
};

