import React from 'react'
import './icons.css'

// The site's own icons. Every part with a class moves in icons.css while the svg carries data-live (see live-icons.js).
const icon = (name, shapes) => function Icon({ size = 24, strokeWidth = 2, ...rest }) {
  return <svg className={'ico ico-' + name} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{shapes}</svg>
}

export const ArrowRight = icon('right', <g className="i-go"><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></g>)
export const ArrowLeft = icon('left', <g className="i-go"><path d="M20 12H4M10.5 5.5 4 12l6.5 6.5" /></g>)
export const ArrowDown = icon('down', <g className="i-go"><path d="M12 4v16M5.5 13.5 12 20l6.5-6.5" /></g>)
export const ChevronRight = icon('right', <g className="i-go"><path d="m9 5 7 7-7 7" /></g>)
export const Plus = icon('plus', <g className="i-turn"><path d="M12 5v14M5 12h14" /></g>)
export const Minus = icon('minus', <path className="i-bar" d="M5 12h14" />)
export const X = icon('x', <><path className="i-draw" pathLength="1" d="m6 6 12 12" /><path className="i-draw i-late" pathLength="1" d="M18 6 6 18" /></>)
export const Check = icon('check', <path className="i-draw" pathLength="1" d="m4.5 12.5 5 5 10-11" />)

export const House = icon('house', <>
  <path className="i-smoke" d="M17 3.500c-1-1 1-1.7 0-3" />
  <path d="M17 7.200V5" />
  <path className="i-roof" d="m2.8 11.6 9.2-8 9.2 8" />
  <path d="M5 10v10.500h14V10" />
  <path className="i-door" d="M9.8 20.500v-6h4.400v6" />
</>)
export const Burger = icon('burger', <>
  <path className="i-bun" d="M3.5 10C3.5 6.2 7.2 4 12 4s8.5 2.2 8.5 6Z" />
  <path className="i-leaf" d="M3 13.200c1.5 0 1.5 1.3 3 1.300s1.5-1.3 3-1.3 1.5 1.3 3 1.3 1.5-1.3 3-1.3 1.5 1.3 3 1.3 1.5-1.3 3-1.3" />
  <path className="i-base" d="M4 17.500h16v.500a2.5 2.5 0 0 1-2.5 2.500h-11A2.5 2.5 0 0 1 4 18Z" />
</>)
export const Flame = icon('flame', <>
  <path className="i-fire" d="M12 2.500c.6 3.8 6.5 5.7 6.5 11.700a6.5 6.5 0 0 1-13 0c0-2.6 1.3-4.3 2.7-5.5.2 1.7.9 2.7 2 3C9.9 8.7 10.3 5.2 12 2.500Z" />
  <path className="i-tongue" d="M12 20.500c-1.5 0-2.5-1-2.5-2.3 0-1.4 1.4-2 2.5-3.6 1.1 1.6 2.5 2.2 2.5 3.6 0 1.3-1 2.3-2.5 2.300Z" />
</>)
export const MapPin = icon('pin', <>
  <ellipse className="i-ring" cx="12" cy="21" rx="6" ry="1.8" />
  <g className="i-hop"><path d="M19 9.500c0 5-7 11.5-7 11.500S5 14.5 5 9.500a7 7 0 0 1 14 0Z" /><circle cx="12" cy="9.5" r="2.5" /></g>
</>)
export const ShoppingBag = icon('bag', <>
  <path className="i-fry" d="M9 6.500V1.5" /><path className="i-fry i-late" d="M12 6.500V0" /><path className="i-fry i-later" d="M15 6.500V1.5" />
  <g className="i-sack"><path d="M5 7.500h14l1.2 13H3.800Z" /><path className="i-handle" d="M8.5 11a3.5 3.5 0 0 0 7 0" /></g>
</>)
export const Globe = icon('globe', <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><ellipse className="i-meridian" cx="12" cy="12" rx="4" ry="9" /></>)
export const Instagram = icon('insta', <><rect x="3" y="3" width="18" height="18" rx="5" /><circle className="i-lens" cx="12" cy="12" r="4" /><path className="i-flash" d="M17.2 6.800h.01" /></>)
export const Search = icon('search', <g className="i-look"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></g>)
export const Share2 = icon('share', <>
  <path className="i-draw" pathLength="1" d="m8.5 10.7 7-4" /><path className="i-draw" pathLength="1" d="m8.5 13.3 7 4" />
  <circle cx="6" cy="12" r="2.8" /><circle className="i-node" cx="18" cy="5.3" r="2.8" /><circle className="i-node i-late" cx="18" cy="18.7" r="2.8" />
</>)
export const RotateCcw = icon('reset', <g className="i-back"><path d="M4 4.500v5h5" /><path d="M4.5 9.500A8.5 8.5 0 1 1 3.5 13" /></g>)

export const Phone = icon('phone', <>
  <path className="i-wave" d="M14.5 6.500a4 4 0 0 1 3 3" /><path className="i-wave i-late" d="M14.5 2.800a7.6 7.6 0 0 1 6.7 6.7" />
  <path className="i-ringing" d="M5.5 3h3l1.7 4.5-2 1.700a12.5 12.5 0 0 0 6.6 6.600l1.7-2L21 15.500v3a2.5 2.5 0 0 1-2.7 2.500C10 20.3 3.7 14 3 5.700A2.5 2.5 0 0 1 5.5 3Z" />
</>)
export const Copy = icon('copy', <><path d="M5 15.500a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8.500a2 2 0 0 1 2 2" /><rect className="i-sheet" x="8.5" y="8.5" width="12.5" height="12.5" rx="2" /></>)
export const Clock = icon('clock', <><circle cx="12" cy="12" r="9" /><path className="i-minute" d="M12 12V6.5" /><path className="i-hour" d="M12 12h3.5" /></>)
export const Truck = icon('truck', <>
  <path className="i-wind" d="M1 8h-3M1 12h-4" />
  <g className="i-cab"><path d="M9 17.500h5.500V5.500H2.500v12H4M14.5 9.500h4l3 4v4H20" /></g>
  <circle cx="6.5" cy="17.8" r="2.2" /><circle cx="17.5" cy="17.8" r="2.2" />
</>)
export const Store = icon('store', <><path className="i-awning" d="M4.5 4h15L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /><path d="M5 12.500v8h14v-8" /><path className="i-door" d="M10 20.500v-5h4v5" /></>)
export const Banknote = icon('cash', <g className="i-note"><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle className="i-coin" cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></g>)
export const CreditCard = icon('card', <g className="i-note"><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19" /><path className="i-draw" pathLength="1" d="M6.5 15h4" /></g>)
export const Trash2 = icon('trash', <><g className="i-lid"><path d="M4 6.500h16M9 6.500V4h6v2.5" /></g><path d="m6 6.5 1 14h10l1-14" /><path d="M10 11v5.500M14 11v5.5" /></>)
