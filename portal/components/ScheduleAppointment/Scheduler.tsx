"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { regions } from "@/components/Branches/RegionList";

type DayStatus = "available" | "unavailable";

const availability: Record<string, DayStatus> = {
  "2025-11-25": "available",
};

export default function Scheduler() {
  const router = useRouter();
  const [selectedOffice, setSelectedOffice] = useState("");
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const today = useMemo(() => new Date(2025, 10, 1), []); // November 2025 baseline to match mock
  const monthDate = useMemo(() => {
    const base = new Date(today);
    base.setMonth(base.getMonth() + monthOffset);
    return base;
  }, [today, monthOffset]);

  const days = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0 Sunday
    const totalDays = new Date(year, month + 1, 0).getDate();

    const grid: Array<{ label: number; dateKey: string; status: DayStatus }> = [];
    for (let i = 1; i <= totalDays; i++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
      grid.push({
        label: i,
        dateKey,
        status: availability[dateKey] ?? "unavailable",
      });
    }
    return { grid, startWeekday };
  }, [monthDate]);

  const handleSelect = (dateKey: string, status: DayStatus) => {
    if (!selectedOffice || status !== "available") return;
    setSelectedDate(dateKey);
  };

  const canContinue = Boolean(selectedOffice && selectedDate);

  return (
    <section className="py-10 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-8">
        <div className="brand-panel p-6">
          <h2 className="text-2xl font-bold text-[var(--brand-blue)] mb-2">Schedule Appointment</h2>
          <p className="text-gray-600 text-sm md:text-base">
            Select a date and time slot for your COMELEC voter services appointment.
          </p>
        </div>

        <div className="brand-panel p-6 space-y-4">
          <h3 className="text-lg font-bold text-[var(--brand-blue)]">Select COMELEC Office</h3>
          <div className="space-y-1">
            <label htmlFor="comelec-office" className="text-sm font-semibold text-gray-700">
              COMELEC Office <span className="text-red-500">*</span>
            </label>
            <select
              id="comelec-office"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30"
              value={selectedOffice}
              onChange={(event) => setSelectedOffice(event.target.value)}
            >
              <option value="">Select COMELEC Office</option>
              {regions.flatMap((region) =>
                region.branches.map((branch) => (
                  <option key={`${region.region}-${branch.name}`} value={`${branch.name} (${region.region})`}>
                    {branch.name} — {region.region}
                  </option>
                ))
              )}
            </select>
            <p className="text-xs text-gray-500">You must appear in person at this office on your scheduled date and time.</p>
          </div>
        </div>

        <div className="brand-panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[var(--brand-blue)]">Select Appointment Date</h3>
          </div>

          {!selectedOffice && (
            <div className="flex items-center gap-2 bg-[var(--brand-yellow-soft)] border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
              <i className="fas fa-exclamation-circle"></i>
              <span>Please select a COMELEC office first to view available schedules.</span>
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between text-sm font-semibold text-gray-700">
              <button
                type="button"
                onClick={() => setMonthOffset((v) => v - 1)}
                className="px-3 py-1 rounded-lg hover:bg-white border border-transparent hover:border-gray-200 transition-colors"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              <span>
                {monthDate.toLocaleString("default", { month: "long" })} {monthDate.getFullYear()}
              </span>
              <button
                type="button"
                onClick={() => setMonthOffset((v) => v + 1)}
                className="px-3 py-1 rounded-lg hover:bg-white border border-transparent hover:border-gray-200 transition-colors"
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>

            <div className="grid grid-cols-7 text-center text-xs font-semibold text-gray-500 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {Array.from({ length: days.startWeekday }).map((_, idx) => (
                <div key={`pad-${idx}`} className="h-12"></div>
              ))}
              {days.grid.map((day) => {
                const isSelected = selectedDate === day.dateKey;
                const isAvailable = day.status === "available";
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => handleSelect(day.dateKey, day.status)}
                    className={`h-14 rounded-lg border text-sm flex flex-col items-center justify-center transition-colors ${
                      isAvailable
                        ? isSelected
                          ? "bg-green-600 text-white border-green-600"
                          : "bg-green-50 text-green-900 border-green-200 hover:border-green-400"
                        : "bg-red-50 text-red-500 border-red-200 cursor-not-allowed"
                    }`}
                    disabled={!isAvailable || !selectedOffice}
                  >
                    <span className="font-semibold">{day.label}</span>
                    <span className="text-[10px]">{isAvailable ? "Available" : "N/A"}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500 inline-block"></span>
                Available
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>
                Not available
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (canContinue) router.push("/apply#schedule");
              }}
              className={`px-5 py-3 rounded-lg font-semibold text-white ${
                canContinue ? "bg-[var(--brand-blue)] hover:bg-[var(--brand-blue-dark)]" : "bg-gray-300 cursor-not-allowed"
              } transition-colors`}
              disabled={!canContinue}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
