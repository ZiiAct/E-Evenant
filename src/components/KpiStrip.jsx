export default function KpiStrip({ items = [] }) {
  const colClass =
    items.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      <div
        className={`grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]`}
      >
        {items.map((item, idx) => (
          <div key={item.label || idx} className="px-6 py-5">
            <div className="text-[12.5px] font-medium text-[#64748B]">
              {item.label}
            </div>
            <div
              className={`mt-2 text-[26px] font-bold tracking-tight tabular-nums leading-none ${
                item.valueClassName || 'text-[#0F2C3D]'
              }`}
            >
              {item.value}
            </div>
            {item.helper && (
              <div className="mt-2 text-[12px] text-[#64748B]">
                {item.helper}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
