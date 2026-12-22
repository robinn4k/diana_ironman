import type { ReactNode, SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }
const make = (body: ReactNode) =>
  function Icon({ size = 24, ...rest }: P) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{body}</svg>
    )
  }

export const SwimIcon = make(<><circle cx="17.5" cy="7.5" r="2.3" /><path d="m4 13 5.5-6 5.5 6M2 18q2.5-2.5 5 0t5 0 5 0 5 0" /></>)
export const BikeIcon = make(<><circle cx="5.5" cy="16" r="3.7" /><circle cx="18.5" cy="16" r="3.7" /><path d="m5.5 16 4-7h6.500l2.500 7M9.500 9l3.500 7h-7.500M8 9h3M16 9l-1-3.500h2.500" /></>)
export const RunIcon = make(<><circle cx="15" cy="4" r="2.1" /><path d="m6 10 4-3 4 2-3 5 4 3v4.500M11 14l-2 4H4.500M14 9l2 3h3.500" /></>)
export const RestIcon = make(<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500ZM15 4h5l-5 5h5" />)
export const HomeIcon = make(<><circle cx="12" cy="12" r="4.500" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M19 5l-1.400 1.400M6.400 17.600 5 19" /></>)
export const MapIcon = make(<><path d="M5 21V4M5 4.500q4-2.500 7.500 0t6.500 0v9q-3 2.500-6.500 0T5 13.500" /></>)
export const CalendarIcon = make(<><rect x="3.500" y="5" width="17" height="16" rx="4" /><path d="M3.500 10.500h17M8 2.500V6M16 2.500V6M8 15h3" /></>)
export const ChartIcon = make(<path d="M3 20h18M6 16v-3M12 16V6M18 16v-6" strokeWidth={3} />)
export const UserIcon = make(<><circle cx="12" cy="8" r="4.500" /><path d="M3.500 21q1-6 8.500-6t8.500 6" /></>)
export const PlusIcon = make(<path d="M12 4v16M4 12h16" strokeWidth={3} />)
export const CheckIcon = make(<path d="m4 13 5 5L20 6" strokeWidth={3} />)
export const XIcon = make(<path d="M6 6l12 12M18 6 6 18" />)
export const HalfIcon = make(<><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500v17a8.500 8.500 0 0 0 0-17Z" fill="currentColor" /></>)
export const FlameIcon = make(<path d="M12 2.500c1 4 6 6 6 11.500a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500-2.500-.500-6 2-10Z" />)
export const ShieldIcon = make(<path d="M12 2.500 4.500 5.500V12c0 5 3.500 8 7.500 9.500 4-1.500 7.500-4.500 7.500-9.500V5.500Z" />)
export const LockIcon = make(<><rect x="5" y="11" width="14" height="10" rx="3" /><path d="M8 11V7.500a4 4 0 0 1 8 0V11" /></>)
export const GiftIcon = make(<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M2.500 7.500h19V11h-19zM12 7.500V21M12 7.500C9 7.500 7 6.500 7 4.800S11 2.500 12 7.500c1-5 5-4.400 5-2.700s-2 2.700-5 2.700Z" /></>)
export const BackIcon = make(<path d="m15 4-8 8 8 8" strokeWidth={3} />)
export const ShareIcon = make(<path d="M12 15V3M8 6.500 12 2.500l4 4M7 10.500H5V21h14V10.500h-2" />)
export const WarnIcon = make(<path d="M12 3.500 2.500 20.500h19ZM12 10v5M12 17.800v.1" />)
export const TargetIcon = make(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /><path d="M12 12v.1" /></>)
export const PinIcon = make(<><path d="M12 21.500q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12Z" /><circle cx="12" cy="9.500" r="2.300" /></>)
