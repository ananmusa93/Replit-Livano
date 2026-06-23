import { Check } from 'lucide-react';

export function GroupHeading({
  step,
  title,
  required,
  complete,
}: {
  step?: number;
  title: string;
  required?: boolean;
  complete?: boolean;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {step != null && (
        <span
          className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
            complete ? 'bg-clay text-white' : 'bg-sand-200 text-ink'
          }`}
        >
          {complete ? <Check size={13} /> : step}
        </span>
      )}
      <h3 className="text-sm font-semibold text-ink">
        {title}
        {required && <span className="text-clay"> *</span>}
      </h3>
    </div>
  );
}
