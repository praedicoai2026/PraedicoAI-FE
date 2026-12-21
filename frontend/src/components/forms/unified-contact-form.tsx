"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { leadCategories } from "@/data/lead-categories";
import { isContactEmailVerificationEnabled } from "@/lib/contact-email-verification";
import { whatsapp } from "@/data/whatsapp";

type Vertical = "AI Solutions" | "AI Trainings";

type ApiResult = {
  error?: string;
  message?: string;
  challengeId?: string;
  retryAfterSeconds?: number;
};

function isApiResult(value: unknown): value is ApiResult {
  return typeof value === "object" && value !== null;
}

const featuresByVertical: Record<Vertical, string[]> = {
  "AI Solutions": leadCategories
    .filter(({ vertical }) => vertical === "AI Business Solutions")
    .map(({ category }) => category),
  "AI Trainings": leadCategories
    .filter(({ vertical }) => vertical === "AI Learning")
    .map(({ category }) => category),
};

const contactMethods = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  ...(whatsapp.configured ? [{ value: "whatsapp", label: "WhatsApp" }] : []),
];

export function UnifiedContactForm({
  defaultVertical = "AI Solutions",
  defaultFeature,
}: {
  defaultVertical?: Vertical;
  defaultFeature?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [vertical, setVertical] = useState<Vertical>(defaultVertical);
  const [feature, setFeature] = useState(
    defaultFeature &&
      featuresByVertical[defaultVertical].includes(defaultFeature)
      ? defaultFeature
      : featuresByVertical[defaultVertical][0],
  );
  const [email, setEmail] = useState("");
  const [verificationId, setVerificationId] = useState("");
  const [code, setCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const query = new URLSearchParams(window.location.search);
    const program = query.get("program");
    const industryValue = query.get("industry");
    const requestedMessage =
      query.get("message") ??
      query.get("problem") ??
      query.get("objectives") ??
      query.get("goal") ??
      query.get("solution") ??
      query.get("subject");
    const message = form.elements.namedItem("message");
    const industry = form.elements.namedItem("industry");

    if (program && message instanceof HTMLTextAreaElement) {
      message.value = `I'm interested in ${program}. Please share more information.`;
    } else if (requestedMessage && message instanceof HTMLTextAreaElement) {
      message.value = requestedMessage.slice(0, 3000);
    }
    if (industryValue && industry instanceof HTMLInputElement) {
      industry.value = industryValue.slice(0, 120);
    }
  }, []);

  function changeVertical(nextVertical: Vertical) {
    setVertical(nextVertical);
    setFeature(featuresByVertical[nextVertical][0]);
  }

  async function sendVerificationCode() {
    setError("");
    setStatus("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address before requesting a code.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/contact/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result: unknown = await response.json();
      if (!response.ok || !isApiResult(result)) {
        setError(
          isApiResult(result) && typeof result.error === "string"
            ? result.error
            : "Unable to send a verification code. Please try again.",
        );
        return;
      }
      if (typeof result.challengeId === "string") {
        setVerificationId(result.challengeId);
        setEmailVerified(false);
        setCode("");
        setStatus("A six-digit verification code was sent to your email.");
      } else {
        setError(
          `Please wait ${typeof result.retryAfterSeconds === "number" ? result.retryAfterSeconds : 60} seconds before requesting another code.`,
        );
      }
    } catch {
      setError("Unable to send a verification code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmail() {
    setError("");
    setStatus("");
    if (!verificationId || !/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code sent to your email.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/contact/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: verificationId, code }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(
          isApiResult(result) && typeof result.error === "string"
            ? result.error
            : "That code could not be verified.",
        );
        return;
      }
      setEmailVerified(true);
      setStatus("Email verified. You can now submit your enquiry.");
    } catch {
      setError("Unable to verify your email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (
      isContactEmailVerificationEnabled &&
      (!emailVerified || !verificationId)
    ) {
      setError("Verify your email address before submitting this enquiry.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const requestedSourcePath = new URLSearchParams(window.location.search).get(
      "sourcePath",
    );
    const sourcePath =
      requestedSourcePath &&
      /^\/demos(?:\/[a-z0-9-]+)?$/.test(requestedSourcePath)
        ? requestedSourcePath
        : window.location.pathname;
    const text = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const lead: Record<string, string | boolean> = {
      category: vertical,
      selectedFeature: feature,
      name: text("name"),
      email: email.trim().toLowerCase(),
      phone: text("phone"),
      message: text("message"),
      consent: formData.get("consent") === "on",
      sourcePath,
    };
    for (const field of ["company", "designation", "industry", "budgetRange"]) {
      const value = text(field);
      if (value) lead[field] = value;
    }
    const preferredContactMethod = text("preferredContactMethod");
    if (preferredContactMethod) {
      lead.preferredContactMethod = preferredContactMethod;
    }
    const honeypot = formData.get("website");
    if (typeof honeypot === "string") lead.website = honeypot;

    setBusy(true);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead,
          ...(isContactEmailVerificationEnabled ? { verificationId } : {}),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(
          isApiResult(result) && typeof result.error === "string"
            ? result.error
            : "Your enquiry could not be submitted. Please try again.",
        );
        return;
      }
      setStatus(
        isApiResult(result) && typeof result.message === "string"
          ? result.message
          : "Your enquiry has been received.",
      );
      formRef.current?.reset();
      setEmail("");
      setVerificationId("");
      setCode("");
      setEmailVerified(false);
    } catch {
      setError("Your enquiry could not be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lead-form-layout">
      <form className="lead-form-card" ref={formRef} onSubmit={submit}>
        <input
          className="lead-form-honeypot"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <fieldset className="lead-vertical-toggle">
          <legend>What are you interested in?</legend>
          {(["AI Solutions", "AI Trainings"] as const).map((option) => (
            <button
              aria-pressed={vertical === option}
              className={vertical === option ? "active" : ""}
              key={option}
              onClick={() => changeVertical(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </fieldset>

        <div className="lead-form-fields">
          <label className="lead-form-field" htmlFor="unified-feature">
            <span>
              Feature or enquiry type <strong aria-hidden="true">*</strong>
            </span>
            <select
              id="unified-feature"
              name="selectedFeature"
              value={feature}
              onChange={(event) => setFeature(event.target.value)}
              required
            >
              {featuresByVertical[vertical].map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="lead-form-field" htmlFor="unified-name">
            <span>
              Full name <strong aria-hidden="true">*</strong>
            </span>
            <input
              id="unified-name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label className="lead-form-field" htmlFor="unified-email">
            <span>
              Email address <strong aria-hidden="true">*</strong>
            </span>
            <input
              id="unified-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailVerified(false);
                setVerificationId("");
              }}
              required
              maxLength={254}
            />
          </label>
          <label className="lead-form-field" htmlFor="unified-phone">
            <span>
              Phone with country code <strong aria-hidden="true">*</strong>
            </span>
            <input
              id="unified-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              minLength={7}
              maxLength={30}
            />
          </label>
          <label className="lead-form-field" htmlFor="unified-company">
            <span>Organization</span>
            <input
              id="unified-company"
              name="company"
              autoComplete="organization"
              maxLength={150}
            />
          </label>
          <label className="lead-form-field" htmlFor="unified-designation">
            <span>Role or designation</span>
            <input
              id="unified-designation"
              name="designation"
              maxLength={120}
            />
          </label>
          <label className="lead-form-field" htmlFor="unified-industry">
            <span>Industry or area of study</span>
            <input id="unified-industry" name="industry" maxLength={120} />
          </label>
          <label className="lead-form-field" htmlFor="unified-contact-method">
            <span>Preferred contact method</span>
            <select
              id="unified-contact-method"
              name="preferredContactMethod"
              defaultValue=""
            >
              <option value="">Select an option</option>
              {contactMethods.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {vertical === "AI Solutions" && (
            <label className="lead-form-field" htmlFor="unified-budget">
              <span>Budget range (optional)</span>
              <input id="unified-budget" name="budgetRange" maxLength={80} />
            </label>
          )}
          <label className="lead-form-field wide" htmlFor="unified-message">
            <span>
              How can we help? <strong aria-hidden="true">*</strong>
            </span>
            <textarea
              id="unified-message"
              name="message"
              rows={4}
              required
              maxLength={3000}
            />
          </label>
        </div>

        {isContactEmailVerificationEnabled && (
          <div className="lead-email-verification">
            <div className="lead-email-verification-heading">
              <div>
                <h2>Verify your email</h2>
                <p>We use this to confirm your enquiry and send a reply.</p>
              </div>
              {emailVerified && <span className="lead-verified">Verified</span>}
            </div>
            {!emailVerified && (
              <div className="lead-otp-actions">
                {verificationId && (
                  <label htmlFor="unified-otp-code">
                    <span>Six-digit code</span>
                    <input
                      id="unified-otp-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      value={code}
                      onChange={(event) =>
                        setCode(
                          event.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      required
                    />
                  </label>
                )}
                <div className="lead-otp-buttons">
                  {!verificationId ? (
                    <button
                      className="button-secondary"
                      type="button"
                      disabled={busy}
                      onClick={sendVerificationCode}
                    >
                      {busy ? "Sending..." : "Send verification code"}
                    </button>
                  ) : (
                    <>
                      <button
                        className="button-secondary"
                        type="button"
                        disabled={busy}
                        onClick={verifyEmail}
                      >
                        {busy ? "Checking..." : "Verify email"}
                      </button>
                      <button
                        className="lead-resend-button"
                        type="button"
                        disabled={busy}
                        onClick={sendVerificationCode}
                      >
                        Resend code
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <label className="lead-consent" htmlFor="unified-consent">
          <input id="unified-consent" name="consent" type="checkbox" required />
          <span>
            I agree that PraedicoAI may use these details to respond to this
            enquiry. See the <Link href="/privacy">privacy notice</Link>.
          </span>
        </label>

        {error && (
          <p className="lead-form-message error" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="lead-form-message success" role="status">
            {status}
          </p>
        )}
        <button
          className="button-primary lead-submit"
          type="submit"
          disabled={busy}
        >
          {busy ? "Submitting..." : "Submit enquiry"}
        </button>
        <p className="lead-form-footnote">
          Please do not include passwords, payment information, or other
          sensitive personal data.
        </p>
      </form>

      <aside className="lead-form-aside">
        <p className="eyebrow">Next steps</p>
        <h2>One conversation. The right team.</h2>
        <p>
          Share what you are exploring, and our team will review your enquiry. A
          submission starts a conversation; it does not confirm an engagement or
          program place.
        </p>
      </aside>
    </div>
  );
}
