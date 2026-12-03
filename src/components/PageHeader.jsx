export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#0F2C3D] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[13.5px] text-[#64748B] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  )
}
