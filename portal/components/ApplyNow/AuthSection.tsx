"use client";

import type { FormEvent } from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const infoCards = [
  {
    title: "Fast Processing",
    description: "Set an appointment online and choose your preferred COMELEC field office.",
    icon: "fa-clock",
  },
  {
    title: "Secure Portal",
    description: "Personal data is secured. Review our privacy policy before proceeding.",
    icon: "fa-shield-halved",
  },
  {
    title: "Nationwide Coverage",
    description: "Select from COMELEC field offices across the Philippines.",
    icon: "fa-map-location-dot",
  },
];

type ActiveForm = "none" | "existing" | "new";

type ExistingFormProps = {
  onForgot: () => void;
};

function ExistingForm({ onForgot }: ExistingFormProps) {
  const router = useRouter();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push("/user-profile");
  };

  return (
    <div className="brand-panel p-8">
      <h2 className="text-2xl font-bold text-[var(--brand-blue)] mb-6">Existing Voter</h2>
      <form className="space-y-5 transition-all duration-300" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="existing-email" className="block text-sm font-medium text-gray-700 mb-2">
            Email
          </label>
          <input
            id="existing-email"
            type="email"
            placeholder="Enter your email address"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
            required
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="existing-password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <button
              type="button"
              onClick={onForgot}
              className="text-sm text-[var(--brand-blue)] hover:underline font-semibold"
            >
              Forgot Password?
            </button>
          </div>
          <input
            id="existing-password"
            type="password"
            placeholder="Enter your password"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[var(--brand-blue)] text-white py-3 rounded-xl font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors text-center inline-flex items-center justify-center"
        >
          Login
        </button>
      </form>
    </div>
  );
}

function NewUserForm() {
  const router = useRouter();
  const [hasExistingRecord, setHasExistingRecord] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const passwordMismatch = Boolean(confirmPassword && password !== confirmPassword);
  const canSubmit = agreeTerms && !passwordMismatch;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    // Redirect to main registration form
    // Pass user info as URL parameters for pre-filling
    const form = event.currentTarget;
    const firstName = (form.elements.namedItem("new-first-name") as HTMLInputElement)?.value || "";
    const lastName = (form.elements.namedItem("new-last-name") as HTMLInputElement)?.value || "";
    const dob = (form.elements.namedItem("new-dob") as HTMLInputElement)?.value || "";
    const email = (form.elements.namedItem("new-email") as HTMLInputElement)?.value || "";

    // Store portal account data in sessionStorage (simulate account creation)
    if (typeof window !== "undefined") {
      sessionStorage.setItem("portal_user", JSON.stringify({
        firstName,
        lastName,
        dob,
        email,
        hasExistingRecord,
        voterReference: hasExistingRecord ? (form.elements.namedItem("voter-reference") as HTMLInputElement)?.value : ""
      }));
      sessionStorage.setItem("is_logged_in", "true");
    }

    // Redirect to user dashboard after account creation
    router.push("/user-profile");
  };

  return (
    <div className="brand-panel p-8">
      <h2 className="text-2xl font-bold text-[var(--brand-blue)] mb-6">New Registration</h2>
      <form className="space-y-5 transition-all duration-300" onSubmit={handleSubmit}>
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Do you have an existing voter record?</p>
          <div className="flex gap-4 text-sm">
            <label htmlFor="voter-record-yes" className="flex items-center gap-2">
              <input
                id="voter-record-yes"
                type="radio"
                name="voter-record"
                className="text-[var(--brand-blue)]"
                checked={hasExistingRecord}
                onChange={() => setHasExistingRecord(true)}
              />
              Yes
            </label>
            <label htmlFor="voter-record-no" className="flex items-center gap-2">
              <input
                id="voter-record-no"
                type="radio"
                name="voter-record"
                className="text-[var(--brand-blue)]"
                checked={!hasExistingRecord}
                onChange={() => setHasExistingRecord(false)}
              />
              No, first-time registration
            </label>
          </div>
        </div>

        {hasExistingRecord && (
          <div>
            <label htmlFor="voter-reference" className="block text-sm font-medium text-gray-700 mb-2">
              Voter ID / Reference No.
            </label>
            <input
              id="voter-reference"
              type="text"
              placeholder="Enter your voter reference number"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
            />
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="new-first-name" className="block text-sm font-medium text-gray-700 mb-2">
              First Name
            </label>
            <input
              id="new-first-name"
              type="text"
              placeholder="Enter your first name"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="new-last-name" className="block text-sm font-medium text-gray-700 mb-2">
              Last Name
            </label>
            <input
              id="new-last-name"
              type="text"
              placeholder="Enter your last name"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="new-dob" className="block text-sm font-medium text-gray-700 mb-2">
            Date of Birth (YYYY-MM-DD)
          </label>
          <input
            id="new-dob"
            type="text"
            placeholder="YYYY-MM-DD"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
            required
          />
        </div>

        <div>
          <label htmlFor="new-email" className="block text-sm font-medium text-gray-700 mb-2">
            Email
          </label>
          <input
            id="new-email"
            type="email"
            placeholder="Enter your email address"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
            required
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="new-password"
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="new-password-confirm" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm Password
            </label>
            <input
              id="new-password-confirm"
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={passwordMismatch}
              className={`w-full border rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none ${
                passwordMismatch ? "border-red-400" : "border-gray-200"
              }`}
              required
            />
            {passwordMismatch && <p className="text-xs text-red-500 mt-2">Passwords do not match.</p>}
          </div>
        </div>

        <div className="flex items-start gap-2 text-sm text-gray-600">
          <input
            id="agree-terms"
            type="checkbox"
            className="mt-1"
            checked={agreeTerms}
            onChange={(event) => setAgreeTerms(event.target.checked)}
          />
          <label htmlFor="agree-terms">
            I agree to the{" "}
            <a href="/terms" className="text-[var(--brand-blue)] font-semibold hover:underline">
              Terms and Conditions
            </a>{" "}
            and{" "}
            <a href="/privacy" className="text-[var(--brand-blue)] font-semibold hover:underline">
              Privacy Policy
            </a>
            .
          </label>
        </div>

        <button
          type="submit"
          className={`w-full py-3 rounded-xl font-semibold transition-colors text-center block ${
            canSubmit
              ? "bg-[var(--brand-blue)] text-white hover:bg-[var(--brand-blue-dark)]"
              : "bg-gray-300 text-gray-600 cursor-not-allowed"
          }`}
          disabled={!canSubmit}
        >
          Register
        </button>
      </form>
    </div>
  );
}

export default function AuthSection() {
  const [activeForm, setActiveForm] = useState<ActiveForm>("none");
  const [showForgot, setShowForgot] = useState(false);

  useEffect(() => {
    const syncFromHash = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (hash === "existing" || hash === "existing-user") {
        setActiveForm("existing");
      } else if (hash === "new") {
        setActiveForm("new");
      } else {
        setActiveForm("none");
      }
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  return (
    <section className="py-16 relative">
      <div id="existing" className="h-0 scroll-mt-32"></div>
      <div id="new" className="h-0 scroll-mt-32"></div>
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        {activeForm === "none" && (
          <div className="brand-panel p-8 text-center text-gray-600">
            <p className="font-semibold text-[var(--brand-blue)] mb-2">Select an option above to get started</p>
            <p>
              Choose <strong>New Registration</strong> if this is your first time, or{" "}
              <strong>Existing Voter Login</strong>{" "}
              to resume a request.
            </p>
          </div>
        )}

        {activeForm === "existing" && <ExistingForm onForgot={() => setShowForgot(true)} />}
        {activeForm === "new" && <NewUserForm />}

        <div className="grid md:grid-cols-3 gap-6 mt-10">
          {infoCards.map((card) => (
            <div key={card.title} className="brand-panel p-6 text-center">
              <div className="w-12 h-12 bg-[var(--brand-blue)] text-white rounded-full flex items-center justify-center mx-auto mb-4">
                <i className={`fas ${card.icon}`}></i>
              </div>
              <h3 className="text-lg font-semibold text-[var(--brand-blue)] mb-2">{card.title}</h3>
              <p className="text-sm text-gray-600">{card.description}</p>
            </div>
          ))}
        </div>
      </div>

      {showForgot && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            aria-hidden="true"
            onClick={() => setShowForgot(false)}
          />
          <div className="sticky top-20 md:top-24 flex justify-center px-4 py-8 pointer-events-none">
            <div
              className="pointer-events-auto relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 p-6 max-h-[80vh] overflow-y-auto"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
                aria-label="Close forgot password"
              >
                <i className="fas fa-times"></i>
              </button>
              <h3 className="text-xl font-semibold text-[var(--brand-blue)] mb-2">Forgot Password</h3>
              <p className="text-sm text-gray-600 mb-4">
                Enter the email associated with your account and we&apos;ll send you a reset link.
              </p>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder="name@email.com"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none mb-4"
              />
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--brand-blue)] text-white hover:bg-[var(--brand-blue-dark)] transition-colors"
                  onClick={() => setShowForgot(false)}
                >
                  Send Reset Link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
