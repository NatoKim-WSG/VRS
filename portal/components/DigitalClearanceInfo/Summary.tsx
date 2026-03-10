import Link from "next/link";

export default function Summary() {
  return (
    <section className="py-10 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 md:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/user-profile"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-blue)] hover:underline"
          >
            <i className="fas fa-arrow-left text-xs"></i>
            Back to Profile
          </Link>
        </div>
        <div className="brand-panel p-6">
          <h2 className="text-2xl font-bold text-[var(--brand-blue)] mb-2">Digital Voter ID Information</h2>
          <p className="text-gray-600 text-sm md:text-base">Confirm your details for your COMELEC digital voter ID.</p>
        </div>

        <div className="brand-panel p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800">Summary</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs uppercase text-gray-500 font-semibold">Recipient</p>
                <p className="text-sm font-semibold text-gray-800">CHRISTIAN JOSE</p>
              </div>
              <div>
                <p className="text-xs uppercase text-gray-500 font-semibold">Email</p>
                <p className="text-sm font-semibold text-gray-800">xtianjose02@gmail.com</p>
              </div>
              <div>
                <p className="text-xs uppercase text-gray-500 font-semibold">Transaction Type</p>
                <p className="text-sm font-semibold text-gray-800">COMELEC Digital Voter ID</p>
              </div>
            </div>

            <div className="bg-[var(--brand-yellow-soft)] border border-yellow-200 rounded-xl p-4 text-sm text-yellow-900 space-y-1">
              <p className="font-semibold">Important Reminders</p>
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                <li>Your digital voter ID will be generated after verification.</li>
                <li>After confirmation, check your account for your digital voter ID.</li>
                <li>For inquiries, contact COMELEC support.</li>
              </ul>
            </div>

            <div className="flex justify-end pt-2">
              <Link
                href="/digital-payment"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[var(--brand-blue)] text-white font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors"
              >
                Continue <i className="fas fa-arrow-right"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
