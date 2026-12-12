import React from 'react';
import { DistrictId, MinigameKind, UpgradeId } from '../game/types';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Hero Heraldic Crest: Alpenglow Sun, Twin Swiss Peaks, and Gilded V-Plow Blade.
 */
export const TimberlineCrestEmblem: React.FC<IconProps> = ({ className = '', size = 60 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <path
      d="M8 9C8 5.686 10.686 3 14 3H50C53.314 3 56 5.686 56 9V35.5C56 48.2 44.8 56.6 32 61C19.2 56.6 8 48.2 8 35.5V9Z"
      fill="#162A24"
      stroke="#D49A3A"
      strokeWidth="2.8"
    />
    <path
      d="M12 11.5C12 9.29 13.79 7.5 16 7.5H48C50.21 7.5 52 9.29 52 11.5V35C52 45.2 42.9 52.3 32 56.2C21.1 52.3 12 45.2 12 35V11.5Z"
      fill="#1D3830"
      stroke="#F2C96B"
      strokeWidth="1"
      strokeOpacity="0.45"
    />
    {/* Alpenglow sun */}
    <circle cx="43.5" cy="19.5" r="6.8" fill="#F2B85B" />
    <circle cx="43.5" cy="19.5" r="4.2" fill="#FDE09B" />
    {/* Twin Alpine Peaks */}
    <path d="M12 40L24.5 17.5L35 33.5L42 23.5L52 40H12Z" fill="#2A584A" />
    <path d="M24.5 17.5L20 26L23.8 24.8L25.8 27.6L28.8 25.3L24.5 17.5Z" fill="#F7F1E3" />
    <path d="M42 23.5L38.8 28.6L41.8 27.9L43.5 30L46 28.4L42 23.5Z" fill="#F7F1E3" />
    {/* Curved Crimson & Brass V-Plow Blade */}
    <path
      d="M15 42.5C23 39 41 39 49 42.5L45.8 49.5C38.5 46.8 25.5 46.8 18.2 49.5L15 42.5Z"
      fill="#C43B2B"
      stroke="#101E19"
      strokeWidth="1.4"
    />
    <path d="M19 44.8C26 42.4 38 42.4 45 44.8" stroke="#F5C451" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="32" cy="52.8" r="2.2" fill="#F5C451" />
  </svg>
);

/**
 * Minted Swiss Brass Snow Coin with Embossed Crystal Snowflake.
 */
export const SnowCoinEmblem: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle cx="14" cy="14" r="12.2" fill="#D49228" stroke="#162A24" strokeWidth="1.8" />
    <circle cx="14" cy="14" r="9.3" fill="#F5C451" stroke="#B67617" strokeWidth="1.1" />
    <path d="M14 7.5V20.5M7.5 14H20.5M9.4 9.4L18.6 18.6M18.6 9.4L9.4 18.6" stroke="#7E4D08" strokeWidth="1.65" strokeLinecap="round" />
    <circle cx="14" cy="14" r="2.4" fill="#FFF3C4" stroke="#7E4D08" strokeWidth="1.2" />
  </svg>
);

/**
 * Timber Pine Emblem for destructible outer forest felling counter.
 */
export const PineTimberEmblem: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect x="12" y="20" width="4" height="5.5" rx="1" fill="#8C532B" stroke="#162A24" strokeWidth="1.4" />
    <path d="M14 4L21.5 13.5H17.5L23 20.5H5L10.5 13.5H6.5L14 4Z" fill="#24664E" stroke="#162A24" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M14 4L17.4 8.5L15 8L14 9.6L12.8 8L10.6 8.5L14 4Z" fill="#F7F1E3" />
  </svg>
);

/**
 * Twin Alpine Brass Airhorn Trumpets Emblem.
 */
export const HornEmblem: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d="M4.5 15.5L15 11.5V20.5L4.5 16.5V15.5Z" fill="#D49228" stroke="#162A24" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M15 11.5L21 8.5V23.5L15 20.5V11.5Z" fill="#F5C451" stroke="#162A24" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M23.5 12.2C24.8 13.8 24.8 18.2 23.5 19.8" stroke="#C43B2B" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="5.5" cy="16" r="2.2" fill="#C43B2B" stroke="#162A24" strokeWidth="1.4" />
  </svg>
);

/**
 * Municipal Garage Arch & Brass Wrench Emblem.
 */
export const GarageEmblem: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d="M3.5 12.5L14 4.5L24.5 12.5V23.5H3.5V12.5Z" fill="#C43B2B" stroke="#162A24" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="7.5" y="13.5" width="13" height="10" rx="1.5" fill="#162A24" />
    <path d="M10.5 16.5H17.5M10.5 19.5H17.5" stroke="#F2C96B" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M11 8.5L14 6.3L17 8.5" stroke="#F7F1E3" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/**
 * Sound Speaker Brass Bell Emblem.
 */
export const SoundEmblem: React.FC<IconProps & { muted: boolean }> = ({
  muted,
  className = '',
  size = 18,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path
      d="M4 9.5H8.2L13.5 5.2V18.8L8.2 14.5H4V9.5Z"
      fill={muted ? '#8C9B95' : '#C43B2B'}
      stroke="#162A24"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M16.5 9L21 15M21 9L16.5 15" stroke="#162A24" strokeWidth="2" strokeLinecap="round" />
    ) : (
      <>
        <path d="M16.4 9.2C17.8 10.6 17.8 13.4 16.4 14.8" stroke="#162A24" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M19 6.8C21.4 9.4 21.4 14.6 19 17.2" stroke="#D49228" strokeWidth="1.8" strokeLinecap="round" />
      </>
    )}
  </svg>
);

/**
 * Brass Pause Bars Emblem.
 */
export const PauseEmblem: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <rect x="6" y="4.5" width="4.4" height="15" rx="1.4" fill="#162A24" stroke="#D49A3A" strokeWidth="1.2" />
    <rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4" fill="#162A24" stroke="#D49A3A" strokeWidth="1.2" />
  </svg>
);

/**
 * Village Uprising / Angry Mob Pitchfork & Torch Shield Emblem.
 */
export const MobUprisingEmblem: React.FC<IconProps> = ({ className = '', size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <circle cx="16" cy="16" r="14" fill="#B52217" stroke="#162A24" strokeWidth="2" />
    <circle cx="16" cy="16" r="11" fill="#8C1810" />
    {/* Pitchfork */}
    <path d="M11 23V12M8.5 8.5V12.5C8.5 13.8 13.5 13.8 13.5 12.5V8.5M11 8V12.8" stroke="#F7F1E3" strokeWidth="1.7" strokeLinecap="round" />
    {/* Flame Torch */}
    <path d="M21 23V14.5" stroke="#D49228" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M21 8C23.5 10.5 24 13.2 21 15C18 13.2 18.5 10.5 21 8Z" fill="#F5C451" stroke="#162A24" strokeWidth="1" />
  </svg>
);

/**
 * Drift Spark Ice Burst Emblem.
 */
export const DriftSparkEmblem: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d="M6 21C9 14 14 10 22 8" stroke="#7ED6FA" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M10 22C13 17 17 14 23 12.5" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" />
    <path d="M21 4L22.2 7.2L25.5 8L22.4 9.5L21.5 12.8L20 9.6L16.8 8.6L19.8 7.2L21 4Z" fill="#FFF3C4" />
  </svg>
);

/**
 * Minigame / Village Favor Emblem (Driveway, Slalom, Hot Cider).
 */
export const FavorEmblem: React.FC<IconProps & { kind: MinigameKind }> = ({
  kind,
  className = '',
  size = 24,
}) => {
  if (kind === 'cocoa') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
        <rect x="6" y="11" width="12.5" height="12" rx="2.5" fill="#C43B2B" stroke="#162A24" strokeWidth="1.6" />
        <path d="M18.5 13.5H21C22.4 13.5 23 14.5 23 16C23 17.5 22.4 18.5 21 18.5H18.5" stroke="#162A24" strokeWidth="1.8" />
        <path d="M9.5 7.5C9.5 5.8 11 5.8 11 4.2M14 8C14 6.2 15.5 6.2 15.5 4.5" stroke="#F5C451" strokeWidth="1.7" strokeLinecap="round" />
        <rect x="8" y="14" width="8.5" height="2.4" rx="1" fill="#F7F1E3" />
      </svg>
    );
  }
  if (kind === 'slalom') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
        <path d="M8 23V6" stroke="#162A24" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M20 23V6" stroke="#162A24" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M8 7L15 9.5L8 12.5V7Z" fill="#C43B2B" stroke="#162A24" strokeWidth="1.2" />
        <path d="M20 7L26 9.5L20 12.5V7Z" fill="#265E94" stroke="#162A24" strokeWidth="1.2" />
        <path d="M5 22C10 18 18 18 23 22" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M5 13L14 5.5L23 13V23H5V13Z" fill="#E8D7B9" stroke="#162A24" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M3.5 13.5L14 4.5L24.5 13.5" stroke="#C43B2B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="11.5" y="16" width="5" height="7" fill="#7D4927" stroke="#162A24" strokeWidth="1.3" />
      <rect x="11.5" y="10.5" width="5" height="3.2" fill="#F5C451" stroke="#162A24" strokeWidth="1.1" />
    </svg>
  );
};

/**
 * District Emblem Badge for the Active Neighborhood Indicator in HUD.
 */
export const DistrictEmblem: React.FC<IconProps & { district: DistrictId }> = ({
  district,
  className = '',
  size = 22,
}) => {
  switch (district) {
    case 'winterMarket':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M4 11.5L7 6H21L24 11.5H4Z" fill="#C43B2B" stroke="#162A24" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9.5 6L8.5 11.5M14 6V11.5M18.5 6L19.5 11.5" stroke="#F7F1E3" strokeWidth="1.6" />
          <rect x="6" y="11.5" width="16" height="10.5" fill="#F2C96B" stroke="#162A24" strokeWidth="1.5" />
          <rect x="9.5" y="15" width="9" height="4" rx="1" fill="#7D4927" />
        </svg>
      );
    case 'grandTheater':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M4 10.5L14 4.5L24 10.5H4Z" fill="#C43B2B" stroke="#162A24" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="5.5" y="10.5" width="17" height="12" fill="#F7F1E3" stroke="#162A24" strokeWidth="1.5" />
          <path d="M9 12V21M14 12V21M19 12V21" stroke="#D49228" strokeWidth="2.1" />
          <rect x="11" y="17" width="6" height="5.5" fill="#9E231A" />
        </svg>
      );
    case 'alpinePark':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <ellipse cx="14" cy="19.5" rx="10" ry="4.5" fill="#7ED6FA" stroke="#162A24" strokeWidth="1.5" />
          <path d="M10 17L14 6.5L18 17H10Z" fill="#24664E" stroke="#162A24" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M18.5 18L21.5 11L24.5 18H18.5Z" fill="#1F5441" stroke="#162A24" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case 'townSquare':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <circle cx="14" cy="14" r="10.5" fill="#24664E" stroke="#162A24" strokeWidth="1.6" />
          <path d="M14 6.5L16 11.4L21.2 11.8L17.2 15.2L18.4 20.4L14 17.6L9.6 20.4L10.8 15.2L6.8 11.8L12 11.4L14 6.5Z" fill="#F5C451" stroke="#162A24" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
    case 'garage':
      return <GarageEmblem size={size} className={className} />;
    case 'timberlands':
      return <PineTimberEmblem size={size} className={className} />;
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M5 13.5L14 6L23 13.5V22.5H5V13.5Z" fill="#E3CCA8" stroke="#162A24" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M3.5 14L14 5L24.5 14" stroke="#7A3E32" strokeWidth="2.3" strokeLinecap="round" />
          <rect x="11.5" y="15.5" width="5" height="7" fill="#24664E" stroke="#162A24" strokeWidth="1.3" />
        </svg>
      );
  }
};

/**
 * Bespoke Multi-Tone Swiss Enamel Emblems for ALL 10 Garage Upgrades!
 */
export const UpgradeEmblem: React.FC<IconProps & { id: UpgradeId }> = ({
  id,
  className = '',
  size = 38,
}) => {
  const wrap = (inner: React.ReactNode, bg = '#162A24') => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="2" y="2" width="36" height="36" rx="9" fill={bg} stroke="#162A24" strokeWidth="2" />
      <rect x="4.5" y="4.5" width="31" height="31" rx="6.5" stroke="#D49A3A" strokeWidth="1" strokeOpacity="0.45" />
      {inner}
    </svg>
  );

  switch (id) {
    case 'blade':
      return wrap(
        <>
          <path d="M8 22C13 17.5 27 17.5 32 22L29.5 29C24 26 16 26 10.5 29L8 22Z" fill="#F5C451" stroke="#101D18" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M11 23.5C15.5 20.8 24.5 20.8 29 23.5" stroke="#C43B2B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M16 18V12.5M24 18V12.5" stroke="#B7C6CC" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        '#1A332B',
      );
    case 'ramBar':
      return wrap(
        <>
          <rect x="8" y="18" width="24" height="5.5" rx="2" fill="#D49228" stroke="#101D18" strokeWidth="1.5" />
          <path d="M10 18L12.5 11.5L15 18M17.5 18L20 10.5L22.5 18M25 18L27.5 11.5L30 18" fill="#E8EEF2" stroke="#101D18" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M11 23.5V28.5M29 23.5V28.5" stroke="#C43B2B" strokeWidth="2.4" strokeLinecap="round" />
        </>,
        '#2C221A',
      );
    case 'spreader':
      return wrap(
        <>
          <path d="M11 10H29L25.5 20H14.5L11 10Z" fill="#C43B2B" stroke="#101D18" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="16.5" y="20" width="7" height="3.5" fill="#D49228" stroke="#101D18" strokeWidth="1.3" />
          <circle cx="12" cy="27.5" r="1.7" fill="#7ED6FA" />
          <circle cx="17" cy="29.5" r="1.7" fill="#F7F1E3" />
          <circle cx="23" cy="29.5" r="1.7" fill="#7ED6FA" />
          <circle cx="28" cy="27.5" r="1.7" fill="#F7F1E3" />
        </>,
        '#1A2C3B',
      );
    case 'engine':
      return wrap(
        <>
          <rect x="10" y="14" width="20" height="13" rx="2.5" fill="#9EB0B8" stroke="#101D18" strokeWidth="1.5" />
          <path d="M14 14V9.5M20 14V9.5M26 14V9.5" stroke="#F5C451" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 20.5H25" stroke="#C43B2B" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M19 29.5L22 25H18L21 20.5" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        '#2A1E24',
      );
    case 'tires':
      return wrap(
        <>
          <circle cx="20" cy="20" r="10.5" fill="#2B363C" stroke="#101D18" strokeWidth="1.6" />
          <circle cx="20" cy="20" r="5" fill="#D49228" stroke="#101D18" strokeWidth="1.3" />
          <path d="M20 8.5V12M20 28V31.5M8.5 20H12M28 20H31.5M12 12L14.5 14.5M25.5 25.5L28 28M28 12L25.5 14.5M14.5 25.5L12 28" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" />
        </>,
        '#1A2E28',
      );
    case 'nitroTank':
      return wrap(
        <>
          <rect x="12" y="11" width="6.5" height="18" rx="3.2" fill="#2A7AC4" stroke="#101D18" strokeWidth="1.4" />
          <rect x="21.5" y="11" width="6.5" height="18" rx="3.2" fill="#2A7AC4" stroke="#101D18" strokeWidth="1.4" />
          <path d="M15.2 11V8.5H24.7V11" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.5 17H16M24 17H25.5" stroke="#7ED6FA" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        '#13273D',
      );
    case 'armor':
      return wrap(
        <>
          <path d="M20 8L30 12.2V21C30 26.8 25.6 30.8 20 32.5C14.4 30.8 10 26.8 10 21V12.2L20 8Z" fill="#7D9099" stroke="#101D18" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M20 11.5L26.5 14.3V20.5C26.5 24.4 23.6 27.2 20 28.5C16.4 27.2 13.5 24.4 13.5 20.5V14.3L20 11.5Z" fill="#B6C6CE" />
          <path d="M20 14.5V25.5M15.5 19.5H24.5" stroke="#C43B2B" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        '#232B30',
      );
    case 'comboAmp':
      return wrap(
        <>
          <path d="M20 8L22.8 15.2L30.5 15.8L24.5 20.8L26.4 28.5L20 24.3L13.6 28.5L15.5 20.8L9.5 15.8L17.2 15.2L20 8Z" fill="#F5C451" stroke="#101D18" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="20" cy="19.5" r="3.2" fill="#C43B2B" />
        </>,
        '#292014',
      );
    case 'airhorn':
      return wrap(
        <>
          <path d="M8.5 21L19.5 16V26L8.5 21Z" fill="#F5C451" stroke="#101D18" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M19.5 16L27 11.5V28.5L19.5 26V16Z" fill="#D49228" stroke="#101D18" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M30 15.5C32 18 32 22 30 24.5" stroke="#7ED6FA" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        '#2C1E17',
      );
    case 'tipJar':
      return wrap(
        <>
          <rect x="11" y="13" width="18" height="17" rx="3" fill="#F2C96B" stroke="#101D18" strokeWidth="1.5" />
          <rect x="13" y="9" width="14" height="4" rx="1.2" fill="#C43B2B" stroke="#101D18" strokeWidth="1.4" />
          <circle cx="20" cy="21.5" r="4.2" fill="#FFF3C4" stroke="#8C560A" strokeWidth="1.4" />
          <path d="M20 19.2V23.8M17.8 21.5H22.2" stroke="#8C560A" strokeWidth="1.5" strokeLinecap="round" />
        </>,
        '#1E3027',
      );
  }
};
