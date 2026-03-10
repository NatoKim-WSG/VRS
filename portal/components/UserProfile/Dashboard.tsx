'use client';

import Link from "next/link";
import { useState, useEffect } from "react";

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="text-sm text-gray-700">
    <p className="text-gray-500">{label}</p>
    <p className="font-semibold">{value}</p>
  </div>
);

// Helper function to load user data
function getUserData() {
  if (typeof window === "undefined") {
    return {
      firstName: "User",
      lastName: "",
      email: "",
      dob: "",
      mobileNumber: ""
    };
  }

  const portalUser = sessionStorage.getItem("portal_user");
  if (portalUser) {
    try {
      const user = JSON.parse(portalUser);
      return {
        firstName: user.firstName || "User",
        lastName: user.lastName || "",
        email: user.email || "",
        dob: user.dob || "",
        mobileNumber: user.mobileNumber || ""
      };
    } catch {
      return {
        firstName: "User",
        lastName: "",
        email: "",
        dob: "",
        mobileNumber: ""
      };
    }
  }

  return {
    firstName: "User",
    lastName: "",
    email: "",
    dob: "",
    mobileNumber: ""
  };
}

export default function Dashboard() {
  const [showTransactions, setShowTransactions] = useState(false);
  const [showNewApplication, setShowNewApplication] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [userData] = useState(getUserData);

  const openTransactions = () => setShowTransactions(true);
  const closeTransactions = () => setShowTransactions(false);
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const fullName = `${userData.firstName} ${userData.lastName}`.trim();
  const initials = `${userData.firstName.charAt(0)}${userData.lastName.charAt(0)}`.toUpperCase();

  return (
    <section className="bg-white/70 py-10 relative">
      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-8">
        <div className="bg-[var(--brand-blue)] text-white rounded-2xl shadow-md p-6 flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-blue-100">What would you like to do today?</p>
            <h2 className="text-2xl md:text-3xl font-bold mt-1">Welcome back, {userData.firstName.toUpperCase()}!</h2>
          </div>
          <div className="text-right text-sm text-blue-100 mt-4 md:mt-0">
            <p>Today is {todayLabel}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_1.2fr] gap-6">
          <div className="bg-white rounded-2xl shadow border border-gray-100 p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[var(--brand-blue)] text-white flex items-center justify-center font-semibold">
                {initials || "U"}
              </div>
              <div>
                <p className="text-sm text-gray-500">Your Information</p>
                <h3 className="text-lg font-bold text-gray-900">{fullName || "User"}</h3>
                <p className="text-sm text-gray-600">{userData.email || "No email provided"}</p>
              </div>
            </div>

            <div className="space-y-3">
              <InfoRow label="Mobile Number" value={userData.mobileNumber || "Not provided"} />
              <InfoRow label="Date of Birth" value={userData.dob || "Not provided"} />
            </div>

            <div>
              <Link
                href="/edit-profile"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-gray-300 text-sm font-medium text-[var(--brand-blue)] hover:bg-[var(--brand-blue)] hover:text-white transition-colors"
              >
                <i className="fas fa-pen"></i>
                Edit Profile
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow border border-gray-100 p-6 space-y-6">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <i className="fas fa-concierge-bell text-[var(--brand-blue)]"></i>
              Services
            </h3>

            <div className="grid gap-4">
              <div className="bg-[var(--brand-blue)] text-white rounded-xl p-4 shadow">
                <h4 className="font-semibold mb-2">Voter Services</h4>
                <p className="text-sm text-blue-100 mb-4">Apply for a new registration or transfer an existing record</p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowNewApplication(true)}
                    className="block w-full bg-white text-[var(--brand-blue)] font-semibold py-2 rounded-md text-center hover:bg-blue-50 transition-colors"
                  >
                    New Registration
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTransfer(true)}
                    className="block w-full bg-transparent border border-white text-white font-semibold py-2 rounded-md text-center hover:bg-white hover:text-[var(--brand-blue)] transition-colors"
                  >
                    Transfer Record
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-base font-semibold text-gray-800 mb-3">Latest Transactions</h4>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="grid grid-cols-3 bg-gray-50 text-sm font-semibold text-gray-600 px-4 py-3">
                  <span>Item</span>
                  <span>Created</span>
                  <span>Payment</span>
                </div>
                <div className="px-4 py-6 text-center text-sm text-gray-500">No transactions found</div>
              </div>
              <div className="text-right mt-3">
                <button
                  type="button"
                  onClick={openTransactions}
                  className="text-sm font-semibold text-[var(--brand-blue)] hover:underline"
                >
                  View All Transactions
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showTransactions && (
        <div className="absolute inset-0 z-50">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={closeTransactions} />
          <div className="sticky top-20 md:top-24 flex justify-center px-4 py-8 pointer-events-none">
            <div
              className="pointer-events-auto relative bg-white rounded-2xl shadow-2xl border border-gray-100 max-w-3xl w-full max-h-[80vh] overflow-y-auto p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4 sticky top-0 bg-white pt-1 pb-3">
                <h3 className="text-lg font-semibold text-gray-800">All Transactions</h3>
                <button type="button" onClick={closeTransactions} className="text-gray-500 hover:text-gray-800">
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="bg-gray-50 border border-dashed border-gray-200 rounded-xl p-8 text-center">
                <p className="text-base font-semibold text-gray-700">No Transactions Found</p>
                <p className="text-sm text-gray-500 mt-1">You don&apos;t have any transactions yet.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNewApplication && (
        <div className="absolute inset-0 z-50">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={() => setShowNewApplication(false)} />
          <div className="sticky top-20 md:top-24 flex justify-center px-4 py-8 pointer-events-none">
            <div
              className="pointer-events-auto relative bg-white rounded-2xl shadow-2xl border border-gray-100 max-w-xl w-full max-h-[80vh] overflow-y-auto p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">New Voter Registration</h3>
                <button
                  type="button"
                  onClick={() => setShowNewApplication(false)}
                  className="text-gray-500 hover:text-gray-800"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Service Purpose <span className="text-red-500">*</span>
                  </label>
                  <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30">
                    <option value="">Select Purpose</option>
                    <option value="new-registration">New Registration</option>
                    <option value="record-update">Record Update</option>
                    <option value="reactivation">Reactivation</option>
                    <option value="overseas">Overseas Voting</option>
                  </select>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      ID Type <span className="text-red-500">*</span>
                    </label>
                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30">
                      <option value="">Select ID Type</option>
                      <option value="drivers-license">Driver&apos;s License</option>
                      <option value="postal-id">Postal ID</option>
                      <option value="passport">Philippine Passport</option>
                      <option value="philsys-id">PhilSys ID (National ID)</option>
                      <option value="sss-umid">SSS ID/UMID</option>
                      <option value="gsis-umid">GSIS ID/UMID</option>
                      <option value="voters-id">Voter&apos;s ID</option>
                      <option value="prc-id">PRC ID</option>
                      <option value="philhealth-id">PhilHealth ID</option>
                      <option value="pagibig-id">Pag-IBIG ID</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      ID Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30"
                      placeholder="Enter your ID number"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewApplication(false)}
                    className="px-4 py-2 rounded-md border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      // Store intent to register in sessionStorage
                      if (typeof window !== "undefined") {
                        sessionStorage.setItem("portal_registration", JSON.stringify(userData));
                      }
                      // Redirect to main registration form
                      window.location.href = "https://103.38.173.74/";
                    }}
                    className="px-5 py-2 rounded-md bg-[var(--brand-blue)] text-white text-sm font-semibold hover:bg-[var(--brand-blue-dark)]"
                  >
                    Continue to Registration
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTransfer && (
        <div className="absolute inset-0 z-50">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" aria-hidden="true" onClick={() => setShowTransfer(false)} />
          <div className="sticky top-20 md:top-24 flex justify-center px-4 py-8 pointer-events-none">
            <div
              className="pointer-events-auto relative bg-white rounded-2xl shadow-2xl border border-gray-100 max-w-lg w-full max-h-[80vh] overflow-y-auto p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">Transfer Application</h3>
                <button
                  type="button"
                  onClick={() => setShowTransfer(false)}
                  className="text-gray-500 hover:text-gray-800"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Reference Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30"
                    placeholder="Enter your reference number"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Your reference number can be found on your previous voter certificate.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTransfer(false)}
                    className="px-4 py-2 rounded-md border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="px-5 py-2 rounded-md bg-[var(--brand-blue)] text-white text-sm font-semibold hover:bg-[var(--brand-blue-dark)]"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
