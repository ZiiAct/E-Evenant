const VARIANT_STYLES = {
  success: 'bg-[#E6F4EA] text-[#15803D]',
  warning: 'bg-[#FEF3C7] text-[#B45309]',
  neutral: 'bg-[#F1F5F9] text-[#475569]',
  danger: 'bg-[#FEE2E2] text-[#B91C1C]',
}

export default function StatusBadge({
  children,
  variant = 'neutral',
  className = '',
  size = 'md',
}) {
  const sizeClass =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px]'
      : 'px-3 py-1 text-[11.5px]'

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-semibold tracking-wide whitespace-nowrap ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.neutral
      } ${sizeClass} ${className}`}
    >
      {children}
    </span>
  )
}
