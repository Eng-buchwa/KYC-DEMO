import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router";

import apiClient from "../api/apiClient";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getRegisterError(error) {
  if (!error.response) return "Unable to connect to the server. Please try again.";
  if (error.response.status === 409) return "An account with this email already exists.";
  if (error.response.status === 422) return "Check your email and password details.";
  return "We could not create your account. Please try again.";
}

export default function RegisterPage() {
  const [form, setForm] = useState({ email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!emailPattern.test(form.email)) nextErrors.email = "Enter a valid email address.";
    if (!form.password) nextErrors.password = "Password is required.";
    else if (form.password.length < 8) nextErrors.password = "Use at least 8 characters.";
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setRequestError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await apiClient.post("/auth/register", {
        email: form.email,
        password: form.password,
      });
      navigate("/login", { replace: true, state: { registered: true } });
    } catch (error) {
      setRequestError(getRegisterError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      onClick={() => setShowPassword((visible) => !visible)}
      aria-label={showPassword ? "Hide passwords" : "Show passwords"}
    >
      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </button>
  );

  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-7">
        <p className="text-sm font-semibold text-brand-600">Join the network</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">
          Create your TRADA account
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Start with secure account access. Organization setup follows later.
        </p>
      </div>

      {requestError ? (
        <div className="mb-6 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700" role="alert">
          {requestError}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          id="register-email"
          name="email"
          type="email"
          label="Work email"
          placeholder="name@company.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <Input
          id="register-password"
          name="password"
          type={showPassword ? "text" : "password"}
          label="Password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          endAdornment={passwordToggle}
        />
        <Input
          id="confirm-password"
          name="confirmPassword"
          type={showPassword ? "text" : "password"}
          label="Confirm password"
          placeholder="Repeat your password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <Button type="submit" size="lg" className="mt-2 w-full" loading={submitting}>
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/login">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
