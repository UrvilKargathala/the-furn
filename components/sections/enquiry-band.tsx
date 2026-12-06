import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui";
import { CONTACT } from "@/app/content/site";

// Slim enquiry prompt for the middle of a page (after the Works grid, at the end of a project)
export function EnquiryBand({ title, text }: { title: string; text: string }) {
  return (
    <section className="px-5 py-16 md:px-12 md:py-20">
      <Reveal className="flex flex-wrap items-center justify-between gap-8 bg-sand p-8 md:p-12">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2>
          <p className="mt-3 max-w-xl text-lg text-ink/70">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href="/contact" arrow>Visit our studio to see more</Button>
          <Button href={CONTACT.whatsapp} variant="outline">WhatsApp us</Button>
        </div>
      </Reveal>
    </section>
  );
}
