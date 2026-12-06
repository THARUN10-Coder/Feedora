import { AlertTriangle, ShieldAlert } from 'lucide-react';

/**
 * FoodSafetyBanner displays consistent safety guidance and disclaimers
 * without certifying food safety.
 */
export default function FoodSafetyBanner({ variant = 'recipient', compact = false }) {
  if (variant === 'donor') {
    return (
      <div
        className={`rounded-xl border border-amber-200 bg-amber-50/80 text-stone-800 ${
          compact ? 'px-4 py-3 text-xs' : 'p-4 text-sm'
        }`}
      >
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-stone-900">
              Donor Food Safety Responsibility
            </p>
            <p className="leading-relaxed text-stone-700">
              Donors are solely responsible for ensuring that donated food is fresh,
              hygienically prepared, properly packed, stored at safe temperatures, and
              accurately described with true preparation, packing, and collection
              deadline times.
            </p>
            <p className="text-xs font-medium text-amber-800">
              Notice: Feedora coordinates logistics only and does not inspect, test, or
              certify the safety of any food donation.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-amber-300/80 bg-amber-50 text-stone-800 ${
        compact ? 'px-4 py-3 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold text-stone-900">
            Food Safety Inspection Reminder
          </p>
          <p className="leading-relaxed text-stone-700">
            Inspect packaging, temperature, smell, and appearance before accepting,
            collecting, or distributing any food. Do not accept or deliver food that
            appears spoiled, contaminated, improperly stored, or past its collection
            deadline.
          </p>
          <p className="text-xs font-medium text-amber-800">
            Notice: Feedora does not certify food safety. Collection and distribution
            automatically stop once the server-enforced UTC deadline has passed.
          </p>
        </div>
      </div>
    </div>
  );
}
