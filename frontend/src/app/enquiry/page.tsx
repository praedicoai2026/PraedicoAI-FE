import type { Metadata } from "next";
import { UnifiedContactForm } from "@/components/forms/unified-contact-form";
import { pageMetadata } from "@/lib/metadata";
import { PageHero } from "@/components/sections/shared";
import { Section } from "@/components/ui/primitives";

type EnquiryPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = pageMetadata(
  "Enquiries",
  "Contact PraedicoAI about AI solutions, training, internships, corporate learning, or college partnerships through one enquiry form.",
  "/enquiry",
);

export default async function EnquiryPage({ searchParams }: EnquiryPageProps) {
  const query = await searchParams;
  const requestedVertical = query.vertical;
  const defaultVertical =
    requestedVertical === "AI Trainings" || typeof query.program === "string"
      ? "AI Trainings"
      : "AI Solutions";

  return (
    <>
      <PageHero
        title="How can we help?"
        description="Choose AI Solutions or AI Trainings, select a feature, and share what you would like to explore."
        eyebrow="Start a conversation"
        path="/enquiry"
      />
      <Section className="lead-enquiry-section">
        <UnifiedContactForm
          defaultVertical={defaultVertical}
          defaultFeature={
            typeof query.program === "string"
              ? "Student AI Training"
              : undefined
          }
        />
      </Section>
    </>
  );
}
