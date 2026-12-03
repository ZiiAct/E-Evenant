export default function ProgressBar({
  value = 0,
  max = 100,
  isFull = false,
  height = 'sm',
  className = '',
}) {
  const percentage =
    max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  const fillColor = isFull || percentage >= 100 ? 'bg-[#C25E28]' : 'bg-[#2D6B82]'
  const heightClass = height === 'md' ? 'h-2.5' : 'h-1.5'

  return (
    <div
      className={`w-full bg-[#EEF2F6] rounded-full overflow-hidden ${heightClass} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillColor}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  )
}
