import { AlertIcon } from "@/components/icons";

export default function EscalationBanner() {
  return (
    <div
      role="alert"
      className="mb-3 flex items-start gap-2.5 rounded-2xl border border-banner-line bg-banner-bg px-4 py-3 text-sm font-medium leading-snug text-banner-fg"
      style={{ boxShadow: "0 0 22px rgba(234, 179, 8, 0.12)" }}
    >
      <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
      <p>Time limits apply here. Confirm with your delegate before you act.</p>
    </div>
  );
}
