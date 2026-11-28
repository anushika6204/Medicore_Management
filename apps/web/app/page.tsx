"use client";

import { useState } from "react";
import Link from "next/link";

const roleOptions = [
  "Patient",
  "Receptionist",
  "Doctor",
  "Nurse",
  "Laboratory",
  "Billing",
  "Administrator",
];

export default function Home() {
  const [role, setRole] = useState("Receptionist");
  const [signedIn, setSignedIn] = useState(false);

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="MediCore home">
            <span className="grid size-9 place-items-center rounded-xl bg-[#0b6bcb] text-lg font-bold text-white">M</span>
            <span className="text-xl font-bold tracking-tight">MediCore</span>
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a className="text-[#0b6bcb]" href="#dashboard">Dashboard</a>
            <a href="#appointments">Appointments</a>
            <a href="#patients">Patients</a>
            <a href="#analytics">Analytics</a>
          </nav>
          <button
            type="button"
            onClick={() => setSignedIn((value) => !value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm hover:bg-slate-50"
          >
            {signedIn ? "A. Morgan" : "Demo sign in"}
          </button>
        </div>
      </header>

      <section id="dashboard" className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 text-sm font-semibold text-[#0b6bcb]">Good morning</p>
            <h1 className="text-3xl font-bold tracking-tight">Hospital overview</h1>
          </div>
          <label className="text-sm font-medium text-slate-600">
            Demo role
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className="ml-3 rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-[#0b6bcb] focus:ring-2 focus:ring-blue-100"
            >
              {roleOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Today's appointments", "42", "+8%", "blue"],
            ["Active patients", "1,284", "+4%", "emerald"],
            ["Lab turnaround", "2.8h", "-12%", "violet"],
            ["Pending billing", "$18.4k", "-3%", "amber"],
          ].map(([label, value, change, color]) => (
            <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className={`mb-5 size-10 rounded-xl bg-${color}-50`} aria-hidden="true" />
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className="mt-1 flex items-end justify-between">
                <strong className="text-3xl">{value}</strong>
                <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{change}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]" id="appointments">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="font-bold">Upcoming appointments</h2>
                <p className="mt-1 text-xs text-slate-500">Today, 28 November</p>
              </div>
              <button type="button" className="rounded-lg bg-[#0b6bcb] px-3 py-2 text-sm font-semibold text-white hover:bg-[#095ba9]">New appointment</button>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                ["09:00", "Morgan Lee", "General Consultation", "Confirmed"],
                ["09:30", "Samira Patel", "Cardiology Follow-up", "Checked in"],
                ["10:00", "Jordan Kim", "Laboratory Review", "Pending"],
                ["10:30", "Alex Rivera", "Annual Wellness", "Confirmed"],
              ].map(([time, name, visit, status]) => (
                <div key={`${time}-${name}`} className="grid grid-cols-[58px_1fr] items-center gap-4 px-5 py-4 sm:grid-cols-[58px_1fr_1fr_100px]">
                  <time className="text-sm font-bold text-slate-700">{time}</time>
                  <strong className="text-sm">{name}</strong>
                  <span className="hidden text-sm text-slate-500 sm:block">{visit}</span>
                  <span className="w-fit justify-self-end rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{status}</span>
                </div>
              ))}
            </div>
          </article>

          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" id="analytics">
            <h2 className="font-bold">Care activity</h2>
            <p className="mt-1 text-sm text-slate-500">Weekly appointment utilization</p>
            <div className="mt-7 flex h-40 items-end gap-3" aria-label="Weekly utilization chart">
              {[48, 68, 57, 82, 74, 91, 63].map((height, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-2">
                  <div className="w-full rounded-t-md bg-[#8dbce8]" style={{ height: `${height}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between text-xs font-medium text-slate-400">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}
            </div>
          </aside>
        </div>

        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Current demo role: <strong>{role}</strong>. Clinical permissions are enforced by the API, not only this interface.
        </p>
      </section>
    </main>
  );
}
