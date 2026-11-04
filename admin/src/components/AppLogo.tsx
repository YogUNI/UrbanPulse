import React, { useState } from 'react';

interface AppLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fallbackText?: string;
  glow?: boolean;
}

const sizeMap = {
  sm: 'w-8 h-8 rounded-lg text-xs',
  md: 'w-10 h-10 rounded-xl text-sm',
  lg: 'w-12 h-12 rounded-2xl text-lg',
  xl: 'w-14 h-14 rounded-2xl text-xl',
};

export const AppLogo: React.FC<AppLogoProps> = ({
  className = '',
  size = 'md',
  fallbackText = 'UP',
  glow = false,
}) => {
  const [imgError, setImgError] = useState(false);

  // Path logo diarahkan ke public/logo.png (atau logo.svg jika file SVG ditaruh di sana)
  // Vite otomatis melayani file dari folder `public/` langsung dari root URL: `/logo.png`
  const logoSrc = '/logo.png';

  const sizeClasses = sizeMap[size];

  if (!imgError) {
    return (
      <img
        src={logoSrc}
        alt="UrbanPulse Logo"
        onError={() => setImgError(true)}
        className={`${sizeClasses} object-contain select-none transition-transform duration-200 ${
          glow ? 'drop-shadow-[0_8px_20px_rgba(37,99,235,0.4)]' : ''
        } ${className}`}
      />
    );
  }

  // Fallback elegan jika logo belum dimasukkan ke folder
  return (
    <div
      className={`${sizeClasses} bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center shadow-md shadow-blue-500/20 select-none ${className}`}
    >
      {fallbackText}
    </div>
  );
};
