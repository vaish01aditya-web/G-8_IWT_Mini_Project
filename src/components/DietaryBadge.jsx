import React from 'react';

export default function DietaryBadge({ dietary, showLabel = false, size = 'md' }) {
  const isVeg = dietary === 'Veg';
  const boxSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    >
      <span
        className={`${boxSize} inline-flex items-center justify-center rounded-[3px] border-[1.5px] bg-white shrink-0 ${
          isVeg ? 'border-[#1B7A3D]' : 'border-[#A62B2B]'
        }`}
      >
        <span
          className={`${dotSize} rounded-full ${
            isVeg ? 'bg-[#1B7A3D]' : 'bg-[#A62B2B]'
          }`}
        />
      </span>
      {showLabel && (
        <span
          className={`text-xs font-semibold ${
            isVeg ? 'text-[#1B7A3D]' : 'text-[#A62B2B]'
          }`}
        >
          {dietary}
        </span>
      )}
    </span>
  );
}
