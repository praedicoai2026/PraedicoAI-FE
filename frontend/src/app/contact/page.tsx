import { UnifiedContactForm } from "@/components/forms/unified-contact-form";
import { PageHero } from "@/components/sections/shared";
import { Section } from "@/components/ui/primitives";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Contact",
  "Send PraedicoAI a project inquiry through the website contact form.",
  "/contact",
);
export default function ContactPage() {
  return (
    <>
      <PageHero
        title="Start a conversation."
        description="Choose AI Solutions or AI Trainings, select what you are interested in, and tell us how we can help."
        eyebrow="Contact PraedicoAI"
        path="/contact"
      />
      <Section className="lead-enquiry-section">
        <UnifiedContactForm />
      </Section>
    </>
  );
}
