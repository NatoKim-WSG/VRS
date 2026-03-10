"use client";

import type { FormEvent } from "react";

const subjects = [
  "Voter Registration",
  "Record Update / Transfer",
  "Overseas Voting",
  "Election Information",
  "Campaign Finance",
  "Technical Support",
  "Other Inquiries",
];

const quickFaqs = [
  {
    question: "What are the office hours?",
    answer: "Monday to Friday: 8:00 AM - 5:00 PM",
  },
  {
    question: "Where can I find election schedules?",
    answer: "Official schedules are posted on the COMELEC website and official channels.",
  },
  {
    question: "Can I register online?",
    answer: "You can start your registration online, but in-person verification may still be required.",
  },
  {
    question: "How can I track my request?",
    answer: "Use your reference number in the COMELEC services portal or contact your field office.",
  },
];

export default function MessageSection() {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <section className="py-20">
      <div className="max-w-6xl mx-auto px-4 md:px-6 grid lg:grid-cols-2 gap-10">
        <div className="brand-panel p-8">
          <h3 className="text-2xl font-bold text-[var(--brand-blue)] mb-2">Send Us a Message</h3>
          <p className="text-gray-600 mb-6">Fill out the form and our team will get back to you as soon as possible.</p>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="faq-full-name" className="block text-sm font-semibold text-gray-700 mb-2">
                Full Name
              </label>
              <input
                id="faq-full-name"
                type="text"
                placeholder="Enter your full name"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              />
            </div>
            <div>
              <label htmlFor="faq-email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="faq-email"
                type="email"
                placeholder="Enter your email address"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              />
            </div>
            <div>
              <label htmlFor="faq-subject" className="block text-sm font-semibold text-gray-700 mb-2">
                Subject
              </label>
              <select
                id="faq-subject"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-600 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none"
              >
                <option value="">Select a topic</option>
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="faq-message" className="block text-sm font-semibold text-gray-700 mb-2">
                Message
              </label>
              <textarea
                id="faq-message"
                rows={4}
                placeholder="How can we help you?"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:border-[var(--brand-blue)] focus:ring-2 focus:ring-[var(--brand-blue)]/20 outline-none resize-none"
              ></textarea>
            </div>
            <button
              type="submit"
              className="w-full bg-[var(--brand-blue)] text-white py-3 rounded-xl font-semibold hover:bg-[var(--brand-blue-dark)] transition-colors"
            >
              Send Message
            </button>
          </form>
        </div>

        <div className="bg-[var(--brand-blue-dark)] text-white rounded-3xl shadow-xl p-10 flex flex-col justify-between gap-8">
          <div>
            <h4 className="text-2xl font-semibold mb-6">Frequently Asked Questions</h4>
            <div className="space-y-5 text-sm">
              {quickFaqs.map((faq) => (
                <div key={faq.question}>
                  <p className="text-[var(--brand-yellow)] font-semibold mb-1">{faq.question}</p>
                  <p className="text-gray-200">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-400 uppercase tracking-wider mb-3">Connect with us</p>
            <div className="flex gap-3 flex-wrap">
              <a
                href="https://www.facebook.com/comelec.ph/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC Facebook"
              >
                <i className="fab fa-facebook-f"></i>
              </a>
              <a
                href="https://www.comelec.gov.ph/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC Website"
              >
                <i className="fas fa-globe"></i>
              </a>
              <a
                href="https://www.instagram.com/comelecph"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC Instagram"
              >
                <i className="fab fa-instagram"></i>
              </a>
              <a
                href="https://www.youtube.com/@COMELEC"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC YouTube"
              >
                <i className="fab fa-youtube"></i>
              </a>
              <a
                href="https://www.tiktok.com/@comelec?lang=en"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC TikTok"
              >
                <i className="fab fa-tiktok"></i>
              </a>
              <a
                href="https://x.com/COMELEC"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                aria-label="COMELEC on X"
              >
                <i className="fab fa-x-twitter"></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
