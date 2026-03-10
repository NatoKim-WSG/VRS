import Image from "next/image";
import Link from "next/link";

export default function PaymentPage() {
  return (
    <section className="py-10 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-8">
        <div className="flex items-center justify-between">
          <Link
            href="/digital-clearance-info"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-blue)] hover:underline"
          >
            <i className="fas fa-arrow-left text-xs"></i>
            Back to Digital Voter ID Info
          </Link>
        </div>
        <div className="brand-panel p-6">
          <h2 className="text-2xl font-bold text-[var(--brand-blue)] mb-2">Service Confirmation</h2>
          <p className="text-gray-600 text-sm md:text-base">Review your details and confirm your request.</p>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-6">
          <div className="brand-panel p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Transaction Summary</h3>
            <div className="space-y-3 text-sm text-gray-700">
              <div>
                <p className="text-xs uppercase text-gray-500 font-semibold">Purpose</p>
                <p className="font-semibold text-gray-800">Digital Voter ID</p>
                <p className="text-xs text-gray-500">For COMELEC voter verification and services</p>
              </div>
              <div>
                <p className="text-xs uppercase text-gray-500 font-semibold">Applicant</p>
                <p className="font-semibold text-gray-800">CHRISTIAN JOSE</p>
                <p className="text-xs text-gray-500">xtianjose02@gmail.com</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-[var(--brand-blue)] bg-[var(--brand-blue-soft)] border border-blue-100 rounded-lg px-3 py-2">
                <i className="fas fa-info-circle"></i>
                <span>Please verify that all information is correct before proceeding.</span>
              </div>
            </div>
          </div>

          <div className="brand-panel p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Cost Breakdown</h3>
            <div className="space-y-2 text-sm text-gray-800">
              <div className="flex items-center justify-between">
                <span>Processing Fee</span>
                <span className="font-semibold">₱140.00</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Service Fee</span>
                <span className="font-semibold">₱25.00</span>
              </div>
              <div className="h-px bg-gray-200 my-2"></div>
              <div className="flex items-center justify-between font-semibold text-gray-900">
                <span>Total Amount</span>
                <span>₱165.00</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--brand-blue)] bg-[var(--brand-blue-soft)] border border-blue-100 rounded-lg px-3 py-2">
                <i className="fas fa-info-circle"></i>
                <span>Service fees are for demonstration purposes only.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="brand-panel p-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Payment Method</h3>
          <div className="space-y-3">
            <label className="flex items-start gap-3 border border-blue-200 bg-[var(--brand-blue-soft)] rounded-lg p-3 cursor-pointer">
              <input type="radio" name="payment" defaultChecked className="mt-1" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">eGovPay</span>
                  <span className="text-[10px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-gray-600">Fast and convenient payment through the official payment gateway.</p>
                <div className="mt-2">
                  <Image src="/egovpay.png" alt="eGovPay" width={96} height={24} className="h-6 w-auto" />
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 border border-gray-200 rounded-lg p-3 cursor-pointer hover:border-gray-300">
              <input type="radio" name="payment" className="mt-1" />
              <div>
                <p className="font-semibold text-gray-900">Mock Payment Channel</p>
                <p className="text-xs text-gray-600">For demo purpose only.</p>
              </div>
            </label>

            <label className="flex items-start gap-3 border border-gray-200 rounded-lg p-3 cursor-pointer hover:border-gray-300">
              <input type="radio" name="payment" className="mt-1" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold text-gray-900">Over-the-Counter Payment</p>
                <p className="text-xs text-gray-600">Pay at the COMELEC office on your appointment date.</p>
                <div className="flex items-start gap-2 text-xs text-yellow-900 bg-[var(--brand-yellow-soft)] border border-yellow-200 rounded-lg px-3 py-2">
                  <i className="fas fa-info-circle mt-0.5"></i>
                  <span>
                    Payment confirmation will happen on-site during your visit.
                  </span>
                </div>
              </div>
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              className="px-6 py-3 rounded-lg bg-[var(--brand-blue)] text-white font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors"
            >
              Proceed to Payment
            </button>
          </div>

          <p className="text-xs text-gray-500 text-center">
            By proceeding, you agree to our{" "}
            <Link href="/terms" className="text-[var(--brand-blue)] font-semibold hover:underline">
              Terms & Conditions
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-[var(--brand-blue)] font-semibold hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
