import { useState } from "react";

import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";

const organizationTypes = [
  ["MANUFACTURER", "Manufacturer"],
  ["DISTRIBUTOR", "Distributor"],
  ["RETAILER", "Retailer"],
  ["LOGISTICS", "Logistics"],
];

export default function OrganizationForm({ onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState({ name: "", organization_type: "" });
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Organization name is required.";
    if (!form.organization_type) nextErrors.organization_type = "Select an organization type.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    onSubmit({ ...form, name: form.name.trim() });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <Input
        id="organization-name"
        name="name"
        label="Organization name"
        placeholder="Enter the registered business name"
        autoComplete="organization"
        maxLength={200}
        value={form.name}
        onChange={handleChange}
        error={errors.name}
      />
      <Select
        id="organization-type"
        name="organization_type"
        label="Organization type"
        value={form.organization_type}
        onChange={handleChange}
        error={errors.organization_type}
        disabled={submitting}
      >
        <option value="">Select business function</option>
        {organizationTypes.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {submitting ? "Creating..." : "Create organization"}
        </Button>
      </div>
    </form>
  );
}
