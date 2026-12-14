import React from 'react';
import { MARK } from './brandGeometry';

const SIZES = {
  sm: { symbol: 20, gap: 'gap-2', name: 'text-sm' },
  md: { symbol: 30, gap: 'gap-2.5', name: 'text-xl' },
  lg: { symbol: 44, gap: 'gap-3', name: 'text-3xl' },
};

/**
 * Marca de Forma: símbolo y, salvo `symbolOnly`, el nombre. Los colores del símbolo son los
 * mismos en claro y oscuro (`--brand*`). `nameClassName` permite ocultar el nombre en pantallas
 * estrechas (`max-sm:sr-only`) sin quitarlo del árbol de accesibilidad.
 */
export const BrandMark = ({ size = 'md', symbolOnly = false, nameClassName = '', className = '' }) => {
  const s = SIZES[size];
  return (
    <span className={`inline-flex items-center leading-none ${s.gap} ${className}`}>
      <svg data-brand-symbol width={s.symbol} height={s.symbol} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <rect width="64" height="64" rx="14" className="fill-brand" />
        <g transform={MARK.offset}>
          <path d={MARK.stem} className="fill-brand-ink" />
          <path d={MARK.arm} className="fill-brand-accent" />
        </g>
      </svg>
      {!symbolOnly && (
        <span className={`inline-block -skew-x-9 font-extrabold tracking-[-0.025em] text-ink ${s.name} ${nameClassName}`}>
          Forma
        </span>
      )}
    </span>
  );
};
