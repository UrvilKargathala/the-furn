import { CONTACT } from "@/app/content/site";
import { phoneIcon, waIcon } from "@/components/ui";

// Call + WhatsApp bar fixed to the bottom on phones and tablets (desktop visitors have the nav and CTA)
export function MobileContactBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-px bg-black/10 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <a href={CONTACT.phone.href} className="flex items-center justify-center gap-2 bg-ink py-4 text-sm font-semibold text-ivory">
        {phoneIcon}Call {CONTACT.phone.label}
      </a>
      <a href={CONTACT.whatsapp} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 bg-[#25D366] py-4 text-sm font-semibold text-white">
        {waIcon("h-5 w-5")}WhatsApp us
      </a>
    </div>
  );
}
