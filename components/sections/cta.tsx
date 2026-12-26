import { Reveal, SplitText, ParallaxImg } from "@/components/motion";
import { Button, Label } from "@/components/ui";
import { CONTACT } from "@/app/content/site";

export function Cta() {
  return (
    <section id="contact">
      <div data-surface="ink" className="relative overflow-hidden bg-ink px-6 py-24 text-center text-ivory md:py-36">
        <ParallaxImg src="/works/casa-rivera/05.jpg" alt="" className="absolute inset-0 opacity-40" />
        <div className="relative">
          
          <Label dark>Start your project</Label>
          <h2 className="mx-auto mt-6 max-w-4xl text-5xl leading-[1] font-bold tracking-tight md:text-8xl">
            <span className="block"><SplitText text="Visit our studio" /></span><span className="block"><SplitText text="to see more." className="text-stone italic" delay={0.2} /></span>
          </h2>
          <Reveal delay={0.3}>
            <p className="mx-auto mt-6 max-w-md text-ivory/75">Walk-ins are welcome. See finishes and hardware, share your details, and we&apos;ll help you finalise a fixed, itemised quote.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Button href="/contact" variant="brass" arrow>Visit our studio to see more</Button>
              <Button href={CONTACT.whatsapp} variant="outline-light">WhatsApp us</Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
