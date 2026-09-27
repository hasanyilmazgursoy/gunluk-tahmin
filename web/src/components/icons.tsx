import type { SVGProps } from 'react'

// Technical-drawing glyphs: 24px grid, 1.5 stroke, square caps, mitred joins.
type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Icon({ size = 24, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const StatsIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 19.5h16M7.5 19.5v-6M12 19.5v-13M16.5 19.5v-9" />
  </Icon>
)

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </Icon>
)

export const BackspaceIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 6h11.5v12H9l-6-6z" />
    <path d="M12.5 9.5l5 5M17.5 9.5l-5 5" />
  </Icon>
)

export const ExternalIcon = (p: IconProps) => (
  <Icon size={14} {...p}>
    <path d="M13 5h6v6M19 5l-8.5 8.5M16.5 14v5.5h-12v-12H10" />
  </Icon>
)

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
)

export const ArrowRightIcon = (p: IconProps) => (
  <Icon size={16} {...p}>
    <path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5" />
  </Icon>
)

export const ShareIcon = (p: IconProps) => (
  <Icon size={18} {...p}>
    <path d="M12 3.5v11M7.5 8L12 3.5 16.5 8M5 12.5v8h14v-8" />
  </Icon>
)
