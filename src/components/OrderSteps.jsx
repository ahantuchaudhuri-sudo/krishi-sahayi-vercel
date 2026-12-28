import { Check } from "lucide-react";
import { ORDER_STEPS } from "../lib/format.js";

// Placed -> Packed -> Out for delivery in Chennai -> Delivered
export default function OrderSteps({ status, testId }) {
  const current = ORDER_STEPS.findIndex((step) => step.key === status);
  return (
    <ol className="grid grid-cols-4 gap-1.5" data-testid={testId}>
      {ORDER_STEPS.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step.key} className="min-w-0" data-testid={`${testId}-${step.key}`} data-done={done}>
            <div className={`h-1.5 rounded-full transition-colors duration-500 ${done ? "bg-emerald-700" : "bg-stone-200"}`} />
            <p className={`mt-2 flex items-start gap-1 text-[11px] font-semibold leading-tight sm:text-xs ${done ? "text-emerald-900" : "text-stone-400"}`}>
              {done && <Check size={12} className="mt-px shrink-0" />} {step.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
