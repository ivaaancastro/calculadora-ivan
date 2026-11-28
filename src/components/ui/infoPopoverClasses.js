/** Receta de InfoPopover (spec-popovers-info): botón «?», disparador de dato y panel flotante. */
export const INFO_POPOVER = {
  /**
   * Botón «?»: 24 px de zona táctil con ratón y 44 px en pantallas táctiles; los márgenes
   * negativos compensan para que el icono de 14 px no mueva el texto que lo rodea.
   */
  button:
    'inline-flex items-center justify-center w-6 h-6 -m-[5px] ml-0 rounded-full align-middle cursor-help text-ink-4 hover:text-action-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-bright [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:-m-[15px] [@media(pointer:coarse)]:-ml-[11px]',
  icon: 'opacity-70',
  /** Disparador alrededor de un dato: toda la ficha, con 44 px como mínimo. */
  area:
    'block min-w-[44px] min-h-[44px] cursor-pointer touch-manipulation rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action-bright',
  /** Zona de la ventana que el panel puede ocupar: sin áreas seguras, cabecera ni barra inferior. */
  layer:
    'fixed z-popover pointer-events-none top-[var(--nav-h-total)] left-[env(safe-area-inset-left,0px)] right-[env(safe-area-inset-right,0px)] bottom-[env(safe-area-inset-bottom,0px)] max-md:bottom-[calc(var(--bottom-nav-h)+var(--bottom-nav-gap)+env(safe-area-inset-bottom,0px))]',
  /** Panel. `left` y `top` los escribe el componente; la animación solo toca opacidad y transformación. */
  panel:
    'group fixed w-[min(18rem,calc(100vw-1rem))] rounded-xl border border-line bg-surface text-left normal-case tracking-normal font-normal shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-action-bright pointer-events-auto data-[state=open]:animate-popover-in data-[state=closed]:animate-popover-out data-[state=closed]:pointer-events-none motion-reduce:data-[state=open]:animate-popover-fade-in motion-reduce:data-[state=closed]:animate-popover-fade-out',
  scroll: 'overflow-y-auto overscroll-contain rounded-xl p-3',
  title: 'mb-1 text-[13px] leading-5 font-semibold text-ink',
  body: 'text-[12px] leading-[1.45] text-ink-2',
  /** Rombo bajo (o sobre) el borde, a la altura del ancla. */
  arrow:
    'absolute w-2.5 h-2.5 -translate-x-1/2 rotate-45 bg-surface border-line group-data-[side=top]:-bottom-[6px] group-data-[side=top]:border-b group-data-[side=top]:border-r group-data-[side=bottom]:-top-[6px] group-data-[side=bottom]:border-t group-data-[side=bottom]:border-l',
};
