import React from 'react';
import { UpgradeId, WeaponId } from '../game/types';

export const WoodenDaggerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M18.5 5.5L14.2 6.6L9.8 11L13 14.2L17.4 9.8L18.5 5.5Z"
      fill="#c98e4e"
      stroke="#362010"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M12.2 11.4L16.5 7.1" stroke="#ebd1a7" strokeWidth="1" strokeLinecap="round" />
    <path d="M8.3 10.2L13.8 15.7" stroke="#6f4322" strokeWidth="2.3" strokeLinecap="round" />
    <path d="M9.7 14.3L6.3 17.7" stroke="#8b552c" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="5.7" cy="18.3" r="1.2" fill="#c98e4e" stroke="#362010" strokeWidth="1" />
  </svg>
);

export const WoodenSwordSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M19.5 3.6L15.1 4.4L6.9 12.6L9.9 15.6L18.1 7.4L19.5 3.6Z"
      fill="#cf9552"
      stroke="#3b2312"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M10.4 12.1L17.5 5" stroke="#f0d8af" strokeWidth="1" strokeLinecap="round" />
    <path d="M5.4 10.6L11.8 17" stroke="#693e1e" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M7.5 14.8L4.2 18.1" stroke="#8d552c" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="3.8" cy="18.5" r="1.4" fill="#a8703b" stroke="#3b2312" strokeWidth="1" />
  </svg>
);

export const StoneDaggerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M18.8 5.2L14 6.2L9.4 11.1L12.7 14.4L17.6 9.8L18.8 5.2Z"
      fill="#a8b4c2"
      stroke="#1e242c"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M11.6 11.8L16.7 6.9" stroke="#e4edf7" strokeWidth="1" strokeLinecap="round" />
    <path d="M8.1 10L14 15.9" stroke="#d9a243" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M9.6 14.4L6.3 17.7" stroke="#6b4225" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="5.7" cy="18.3" r="1.2" fill="#d9a243" stroke="#1e1510" strokeWidth="1" />
  </svg>
);

export const StoneAxeSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <line x1="4.8" y1="19.6" x2="17.2" y2="6.2" stroke="#855129" strokeWidth="2.8" strokeLinecap="round" />
    <path
      d="M12.2 5.4C15.8 4.1 19.3 5.2 20.5 8.1C18.5 10.3 16.5 11.4 13.7 11.6L12.2 5.4Z"
      fill="#9aa6b5"
      stroke="#1c2229"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M17.8 5.9C19.2 6.8 19.8 7.8 19.6 8.8" stroke="#e2ebf5" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="12.2" y="8.2" width="3" height="2" rx="0.6" transform="rotate(-42 13.7 9.2)" fill="#d9a243" />
  </svg>
);

export const StoneWarhammerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <line x1="5" y1="19.5" x2="15" y2="9.5" stroke="#7d4a26" strokeWidth="2.8" strokeLinecap="round" />
    <rect
      x="10.8"
      y="3.6"
      width="9.8"
      height="6"
      rx="1.2"
      transform="rotate(42 15.7 6.6)"
      fill="#8b96a6"
      stroke="#1e242c"
      strokeWidth="1.4"
    />
    <path d="M13 5L17.4 9.2" stroke="#dce6f2" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="15.5" cy="7" r="1.4" fill="#d9a243" stroke="#1e1510" strokeWidth="0.9" />
  </svg>
);

export const StoneSwordSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M20.2 2.8L15.6 3.5L6.5 12.6L9.9 16L19 6.9L20.2 2.8Z"
      fill="#b4c1d0"
      stroke="#1c2229"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M9.8 12.6L18.1 4.3" stroke="#eef4fb" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M4.6 10.6L12.4 18.4" stroke="#d9a243" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M7.6 14.9L3.8 18.7" stroke="#6f4323" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="3.4" cy="19.1" r="1.5" fill="#d9a243" stroke="#1e1510" strokeWidth="1" />
  </svg>
);

export const IronDaggerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M19.2 4.8L14.2 5.9L9.2 11.2L12.4 14.4L17.7 9.4L19.2 4.8Z"
      fill="#cfd8e3"
      stroke="#1b222a"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M11.6 11.8L17.4 6.2" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M7.8 9.8L13.8 15.8" stroke="#626c78" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M9.4 14.2L5.9 17.7" stroke="#472a18" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="5.2" cy="18.4" r="1.3" fill="#cfd8e3" stroke="#1b222a" strokeWidth="1" />
  </svg>
);

export const IronAxeSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <line x1="4.5" y1="19.8" x2="17.8" y2="5.8" stroke="#5c361c" strokeWidth="2.9" strokeLinecap="round" />
    <path
      d="M11.5 5.6C15.5 3.6 19.6 4.7 21.1 8.4C19.2 11.2 16.4 12.6 13.2 12.2L11.5 5.6Z"
      fill="#b8c4d1"
      stroke="#1a2027"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M18.2 5.4C19.8 6.4 20.4 7.7 20.1 9.1" stroke="#f5f9ff" strokeWidth="1.3" strokeLinecap="round" />
    <rect x="11.8" y="8.2" width="3.2" height="2.2" rx="0.6" transform="rotate(-43 13.4 9.3)" fill="#4d555e" />
  </svg>
);

export const IronWarhammerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <line x1="4.8" y1="19.8" x2="15.2" y2="9.4" stroke="#4f2f19" strokeWidth="2.8" strokeLinecap="round" />
    <path
      d="M11.8 4.4L14.2 2L21.5 9.3L19.1 11.7L11.8 4.4Z"
      fill="#7f8b98"
      stroke="#191f26"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M18.4 4.8L20.8 2.8" stroke="#d9e3ee" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M10.4 5.2L9.2 3.8" stroke="#cfd8e3" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M13.6 4.1L18.8 9.3" stroke="#e4edf7" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="15.2" cy="7.4" r="1.4" fill="#d9a243" stroke="#1b1510" strokeWidth="0.9" />
  </svg>
);

export const IronSwordSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M20.6 2.4L16.2 3.2L6.6 12.8L9.8 16L19.4 6.4L20.6 2.4Z"
      fill="#dce6f0"
      stroke="#181f27"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M9.6 12.8L18.4 4" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M4.5 10.5L12.5 18.5" stroke="#5f6a77" strokeWidth="2.7" strokeLinecap="round" />
    <path d="M7.5 15L3.8 18.7" stroke="#452917" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="3.3" cy="19.2" r="1.5" fill="#d9a243" stroke="#181f27" strokeWidth="1" />
  </svg>
);

export const IronSickleSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M5.2 19.2L9.4 15"
      stroke="#6d4222"
      strokeWidth="2.9"
      strokeLinecap="round"
    />
    <circle cx="4.8" cy="19.6" r="1.4" fill="#d9a243" stroke="#1b1510" strokeWidth="1" />
    <path
      d="M9.4 15C14.8 15 19.5 10.6 18.8 4.4C17.2 8.2 14.3 10.6 9.8 11.4L9.4 15Z"
      fill="#dce6f0"
      stroke="#181f27"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M11.4 13.3C14.6 12.6 17.1 10.2 18.1 6.8"
      stroke="#ffffff"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <rect x="8.1" y="13.2" width="2.8" height="1.9" rx="0.6" transform="rotate(-45 9.5 14.1)" fill="#d9a243" />
  </svg>
);

export const SwordSvg = StoneSwordSvg;

export const CoinSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" fill="#d9a243" stroke="#7a4c11" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="5.5" stroke="#fff0b8" strokeWidth="1.2" strokeOpacity="0.65" />
    <path d="M12 8.5V15.5" stroke="#7a4c11" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const AnvilSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M4 9H19L21 7H16V5H7V7H2L4 9Z"
      fill="#9aa4b2"
      stroke="#1e1510"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M7 9H15L14 15H17V18H6V15H8L7 9Z" fill="#5e6570" stroke="#1e1510" strokeWidth="1.4" />
  </svg>
);

export const ShopDoorIcon: React.FC<{ open: boolean; className?: string }> = ({
  open,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    {/* Awning / Lintels */}
    <path
      d="M3.5 7.5L5.2 4H18.8L20.5 7.5H3.5Z"
      fill={open ? '#f3c45d' : '#a8654e'}
      stroke="#1e1510"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Doorframe */}
    <rect
      x="5"
      y="7.5"
      width="14"
      height="13"
      rx="1"
      fill={open ? '#1c120c' : '#5e3920'}
      stroke="#e6cfa3"
      strokeWidth="1.4"
    />
    {open ? (
      <>
        {/* Swung-open side leaves */}
        <path d="M5 7.5L8.2 9V19L5 20.5V7.5Z" fill="#b97a42" stroke="#1e1510" strokeWidth="1" />
        <path d="M19 7.5L15.8 9V19L19 20.5V7.5Z" fill="#b97a42" stroke="#1e1510" strokeWidth="1" />
        <circle cx="12" cy="14" r="2.2" fill="#7fd18b" />
      </>
    ) : (
      <>
        {/* Closed center double doors with lock bar */}
        <line x1="12" y1="7.5" x2="12" y2="20.5" stroke="#1e1510" strokeWidth="1.5" />
        <circle cx="10.2" cy="14" r="1" fill="#f3c45d" />
        <circle cx="13.8" cy="14" r="1" fill="#f3c45d" />
        <path d="M7.5 17.5L16.5 10.5" stroke="#e58478" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const WeaponIcon: React.FC<{ weaponId: WeaponId; className?: string }> = ({
  weaponId,
  className,
}) => {
  switch (weaponId) {
    case 'woodenDagger':
      return <WoodenDaggerSvg className={className} />;
    case 'woodenSword':
      return <WoodenSwordSvg className={className} />;
    case 'stoneDagger':
      return <StoneDaggerSvg className={className} />;
    case 'stoneAxe':
      return <StoneAxeSvg className={className} />;
    case 'stoneWarhammer':
      return <StoneWarhammerSvg className={className} />;
    case 'stoneSword':
      return <StoneSwordSvg className={className} />;
    case 'ironDagger':
      return <IronDaggerSvg className={className} />;
    case 'ironAxe':
      return <IronAxeSvg className={className} />;
    case 'ironWarhammer':
      return <IronWarhammerSvg className={className} />;
    case 'ironSword':
      return <IronSwordSvg className={className} />;
    case 'ironSickle':
      return <IronSickleSvg className={className} />;
    case 'knightShield':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 3L19.5 5.6V11.8C19.5 16.4 16.2 19.8 12 21.3C7.8 19.8 4.5 16.4 4.5 11.8V5.6L12 3Z"
            fill="#6b21a8"
            stroke="#fbbf24"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M12 6.5V16.8M8.4 10.6H15.6" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="10.6" r="1.5" fill="#fbbf24" />
        </svg>
      );
    case 'battleAxe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <line x1="4.5" y1="19.5" x2="15.2" y2="8.8" stroke="#7c4a21" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 11L15.6 13.6L12.6 15.2L11.2 12.6Z" fill="#dc2626" stroke="#991b1b" strokeWidth="0.9" />
          <path
            d="M20.4 3.6L16.4 10.6L13.4 7.6L20.4 3.6Z"
            fill="#e2e8f0"
            stroke="#fbbf24"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="14.6" cy="9.4" r="1.4" fill="#fbbf24" stroke="#78350f" strokeWidth="0.8" />
          <circle cx="4.4" cy="19.6" r="1.2" fill="#fbbf24" />
        </svg>
      );
    case 'royalBow':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M15.5 3.5C9 6.5 7 12 7 12C7 12 9 17.5 15.5 20.5"
            stroke="#059669"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M15.5 3.5C12.5 5.5 10.5 8.5 10 12C10.5 15.5 12.5 18.5 15.5 20.5"
            stroke="#facc15"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <line x1="15.5" y1="3.8" x2="15.5" y2="20.2" stroke="#e2e8f0" strokeWidth="1.2" />
          <line x1="5" y1="12" x2="19.5" y2="12" stroke="#fbbf24" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M17.2 9.8L20 12L17.2 14.2" fill="#facc15" />
        </svg>
      );
    case 'arcaneStaff':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <line x1="7" y1="20.5" x2="15.5" y2="9.5" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M13 8.5C13 6 15.5 4 17.5 4.5C19.5 5 20 7.5 18 9.5" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="16.5,4.2 19.6,7.4 16.5,10.6 13.4,7.4" fill="#22d3ee" stroke="#e0f2fe" strokeWidth="1.1" />
        </svg>
      );
  }
};

export const UpgradeIcon: React.FC<{ upgradeId: UpgradeId; className?: string }> = ({
  upgradeId,
  className = 'w-6 h-6',
}) => {
  if (upgradeId === 'craftSpeed') {
    return <AnvilSvg className={className} />;
  }
  if (upgradeId === 'displayCapacity') {
    return <RackSvg className={className} />;
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="#2e231c" stroke="#d9a243" strokeWidth="2" />
      <path d="M12 7.5V12L15.2 14" stroke="#f5ead6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const RackSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="3.5" rx="1" fill="#a86d38" stroke="#1e1510" strokeWidth="1.2" />
    <rect x="3" y="13" width="18" height="3.5" rx="1" fill="#a86d38" stroke="#1e1510" strokeWidth="1.2" />
    <line x1="6" y1="4" x2="6" y2="20" stroke="#d9a243" strokeWidth="2" strokeLinecap="round" />
    <line x1="18" y1="4" x2="18" y2="20" stroke="#d9a243" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const RegisterSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="3" y="13" width="18" height="7" rx="1.5" fill="#7d4a26" stroke="#1e1510" strokeWidth="1.4" />
    <path d="M5 13L7 6H17L19 13H5Z" fill="#a86d38" stroke="#1e1510" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="8.5" y="8" width="7" height="3" rx="0.8" fill="#2a1d15" stroke="#d9a243" strokeWidth="1" />
    <circle cx="12" cy="16.5" r="1.4" fill="#f3c45d" />
  </svg>
);

export const LedgerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M5 4.5C5 3.7 5.7 3 6.5 3H18.5V19.5H6.5C5.7 19.5 5 18.8 5 18V4.5Z"
      fill="#7c4723"
      stroke="#1e1510"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M6.5 17.5H18.5V20.5H6.5C5.7 20.5 5 19.8 5 19V17.5" fill="#e8d8b7" stroke="#1e1510" strokeWidth="1.3" />
    <rect x="8.5" y="6.5" width="7" height="2" rx="0.8" fill="#f3c45d" />
    <line x1="8.5" y1="11.5" x2="15.5" y2="11.5" stroke="#f3c45d" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="8.5" y1="14.2" x2="13.5" y2="14.2" stroke="#d9a243" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const HammerSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <line x1="5.5" y1="18.5" x2="14.5" y2="9.5" stroke="#8f562b" strokeWidth="2.8" strokeLinecap="round" />
    <path
      d="M11 6.5L16.5 4L20 7.5L17.5 13L11 6.5Z"
      fill="#cfd8e3"
      stroke="#1e1510"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M13.5 6.2L17.8 10.5" stroke="#f3c45d" strokeWidth="1.3" />
  </svg>
);

export const StaffRoleSvg: React.FC<{
  role: 'cashier' | 'producer' | 'stocker';
  className?: string;
}> = ({ role, className = 'w-6 h-6' }) => {
  if (role === 'cashier') return <RegisterSvg className={className} />;
  if (role === 'producer') return <HammerSvg className={className} />;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="9" width="16" height="11" rx="2" fill="#8c532b" stroke="#1e1510" strokeWidth="1.5" />
      <path d="M4 13H20" stroke="#d9a243" strokeWidth="1.6" />
      <path d="M9 9V6.5C9 5.4 9.9 4.5 11 4.5H13C14.1 4.5 15 5.4 15 6.5V9" stroke="#d9a243" strokeWidth="1.8" />
    </svg>
  );
};
