"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function IncorporationCertificateModal() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="incorporation-certificate-dialog"
      aria-labelledby="incorporation-certificate-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <button
        className="icon-button incorporation-certificate-close"
        type="button"
        aria-label="Close certificate"
        onClick={() => dialog.current?.close()}
      >
        <X size={20} aria-hidden="true" />
      </button>
      <h2 id="incorporation-certificate-title">Certificate of Incorporation</h2>
      <iframe
        src="/documents/incorporation-certificate.pdf#toolbar=0&navpanes=0"
        title="PraedicoAI Certificate of Incorporation"
      />
    </dialog>
  );
}
