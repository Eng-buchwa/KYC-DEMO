import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";

import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import { useAuth } from "../context/AuthContext";

function getLoginError(error) {
  if (!error.response) return "Unable to connect to the server. Please try again.";
  if (error.response.status === 401) return "Invalid email or password.";
  if (error.response.status === 422) return "Enter a valid email and password.";
  return "We could not sign you in. Please try again.";
}

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(form);
      const destination = location.state?.from?.pathname || "/dashboard";
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getLoginError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-8">
        <p className="text-sm font-semibold text-brand-600">Welcome back</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">
          Sign in to your workspace
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Access your organization&apos;s secure TRADA account.
        </p>
      </div>

      {location.state?.registered ? (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-success-50 px-4 py-3 text-sm text-emerald-800" role="status">
          Account created successfully. You can now sign in.
        </div>
      ) : null}

      {error ? (
        <div className="mb-6 rounded-lg border border-red-200 bg-danger-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      ) : null}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <Input
          id="email"
          name="email"
          type="email"
          label="Email address"
          placeholder="name@company.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <Input
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          required
          endAdornment={
            <button
              type="button"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          }
        />
        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        New to TRADA?{" "}
        <Link className="font-semibold text-brand-600 hover:text-brand-700" to="/register">
          Create an account
        </Link>
      </p>
    </Card>
  );
}
