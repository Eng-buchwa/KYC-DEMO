import { useState } from "react";

import Button from "../ui/Button";
import Input from "../ui/Input";

export default function KYCForm({ onSubmit, submitting }) {
  const [form, setForm] = useState({ registration_number: "", tin: "" });
  const [tinDocument, setTinDocument] = useState(null);
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleDocumentChange = (event) => {
    setTinDocument(event.target.files?.[0] || null);
    setErrors((current) => ({ ...current, tin_document: "" }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.registration_number.trim()) {
      nextErrors.registration_number = "Registration number is required.";
    }
    if (!form.tin.trim()) nextErrors.tin = "TIN is required.";
    if (!tinDocument) {
      nextErrors.tin_document = "TIN document is required.";
    } else if (tinDocument.size > 5 * 1024 * 1024) {
      nextErrors.tin_document = "TIN document must be 5 MB or smaller.";
    } else if (!["application/pdf", "image/jpeg", "image/png"].includes(tinDocument.type)) {
      nextErrors.tin_document = "Choose a PDF, JPG, or PNG file.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSubmit({
      registration_number: form.registration_number.trim(),
      tin: form.tin.trim(),
      tin_document: tinDocument,
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <Input
        id="registration-number"
        name="registration_number"
        label="Registration number"
        placeholder="e.g. REG-10001"
        maxLength={100}
        value={form.registration_number}
        onChange={handleChange}
        error={errors.registration_number}
      />
      <Input
        id="tin"
        name="tin"
        label="Tax identification number (TIN)"
        placeholder="e.g. TIN-123456789"
        maxLength={100}
        value={form.tin}
        onChange={handleChange}
        error={errors.tin}
      />
      <div>
        <label htmlFor="tin-document" className="block text-sm font-semibold text-ink-800">
          TIN document
        </label>
        <input
          id="tin-document"
          name="tin_document"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleDocumentChange}
          aria-invalid={Boolean(errors.tin_document)}
          aria-describedby={errors.tin_document ? "tin-document-error" : "tin-document-help"}
          className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-ink-800 hover:file:bg-slate-200"
        />
        {errors.tin_document ? (
          <p id="tin-document-error" className="mt-1.5 text-sm text-red-600">
            {errors.tin_document}
          </p>
        ) : (
          <p id="tin-document-help" className="mt-1.5 text-xs text-slate-500">
            Upload the matching TIN proof as PDF, JPG, or PNG, up to 5 MB.
          </p>
        )}
      </div>
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={submitting} className="w-full sm:w-auto">
          {submitting ? "Submitting..." : "Submit KYC application"}
        </Button>
      </div>
    </form>
  );
}
