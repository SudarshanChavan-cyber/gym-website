'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from './supabase';

const COUNTRIES = [
  { code: '+91', label: '🇮🇳 +91', name: 'India', digits: 10 },
  { code: '+1', label: '🇺🇸 +1', name: 'USA', digits: 10 },
  { code: '+44', label: '🇬🇧 +44', name: 'UK', digits: 10 },
  { code: '+971', label: '🇦🇪 +971', name: 'UAE', digits: 9 },
  { code: '+61', label: '🇦🇺 +61', name: 'Australia', digits: 9 },
];

export default function Home() {
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('Muscle Gain');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  function scrollToSection(e, id) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleCountryChange(newCode) {
    setCountryCode(newCode);
    const nextCountry = COUNTRIES.find((c) => c.code === newCode) || COUNTRIES[0];
    setPhone((prev) => prev.slice(0, nextCountry.digits));
  }

  function handlePhoneChange(val) {
    const onlyDigits = val.replace(/\D/g, '').slice(0, selectedCountry.digits);
    setPhone(onlyDigits);
  }

  async function handleTrialSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (phone.length !== selectedCountry.digits) {
      setErrorMsg(
        `Please enter a valid ${selectedCountry.digits}-digit mobile number for ${selectedCountry.name}.`
      );
      return;
    }

    setSubmitting(true);
    const fullPhone = `${countryCode} ${phone}`;

    const { error } = await supabase
      .from('trial_leads')
      .insert([{ name: name.trim(), phone: fullPhone, goal }]);

    setSubmitting(false);

    if (error) {
      setErrorMsg('Could not submit right now: ' + error.message);
    } else {
      setSubmitted(true);
      setName('');
      setPhone('');
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-white font-sans">
      {/* 1. NAVBAR */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto border-b border-zinc-800">
        <h1 className="text-2xl font-extrabold tracking-wider text-orange-500">
          IRON<span className="text-white">CORE</span>
        </h1>
        <div className="hidden md:flex gap-8 text-sm text-zinc-300">
          <a
            href="#plans"
            onClick={(e) => scrollToSection(e, 'plans')}
            className="hover:text-orange-400 transition"
          >
            Membership
          </a>
          <a
            href="#features"
            onClick={(e) => scrollToSection(e, 'features')}
            className="hover:text-orange-400 transition"
          >
            Facilities
          </a>
          <a
            href="#trial"
            onClick={(e) => scrollToSection(e, 'trial')}
            className="hover:text-orange-400 transition"
          >
            Free Trial
          </a>
        </div>
        <a
          href="#trial"
          onClick={(e) => scrollToSection(e, 'trial')}
          className="bg-orange-500 hover:bg-orange-600 text-black font-bold px-5 py-2 rounded-lg text-sm transition"
        >
          Join Now
        </a>
      </nav>

      {/* 2. HERO SECTION */}
      <section className="max-w-6xl mx-auto px-6 py-24 text-center">
        <span className="bg-zinc-900 border border-zinc-700 text-orange-400 text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-widest">
          Open 5:30 AM – 10:30 PM Daily
        </span>
        <h2 className="text-4xl md:text-6xl font-extrabold mt-6 leading-tight">
          BUILD STRENGTH. <br />
          <span className="text-orange-500">TRANSFORM YOUR BODY.</span>
        </h2>
        <p className="text-zinc-400 max-w-xl mx-auto mt-5 text-lg">
          Certified trainers, Olympic-grade equipment, and personalized workout
          tracking inside our member mobile app.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <a
            href="#trial"
            onClick={(e) => scrollToSection(e, 'trial')}
            className="bg-orange-500 hover:bg-orange-600 text-black font-bold px-7 py-3.5 rounded-xl transition"
          >
            Book 1-Day Free Trial
          </a>
          <a
            href="#plans"
            onClick={(e) => scrollToSection(e, 'plans')}
            className="border border-zinc-700 hover:border-zinc-500 px-7 py-3.5 rounded-xl font-semibold transition"
          >
            View Plans
          </a>
        </div>
      </section>

      {/* 3. FACILITIES */}
      <section id="features" className="scroll-mt-6 max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
          <h3 className="text-xl font-bold text-orange-400">QR App Check-In</h3>
          <p className="text-zinc-400 mt-2 text-sm">
            No plastic cards. Scan your phone at the desk and track your workouts daily.
          </p>
        </div>
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
          <h3 className="text-xl font-bold text-orange-400">Personal Trainers</h3>
          <p className="text-zinc-400 mt-2 text-sm">
            1-on-1 guidance for fat loss, muscle gain, and injury-safe form correction.
          </p>
        </div>
        <div className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800">
          <h3 className="text-xl font-bold text-orange-400">Steam & Lockers</h3>
          <p className="text-zinc-400 mt-2 text-sm">
            Hygienic shower rooms, dedicated lockers, and post-workout recovery zone.
          </p>
        </div>
      </section>

      {/* 4. MEMBERSHIP PLANS */}
      <section id="plans" className="scroll-mt-6 max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Membership Plans</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {/* Monthly */}
          <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold">Monthly</h3>
              <p className="text-4xl font-extrabold mt-4">₹1,499 <span className="text-sm font-normal text-zinc-400">/mo</span></p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Full Gym & Cardio Access</li>
                <li>✓ Mobile App Workout Log</li>
                <li>✓ Locker Facility</li>
              </ul>
            </div>
            <a
              href="#trial"
              onClick={(e) => scrollToSection(e, 'trial')}
              className="mt-8 block text-center border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3 rounded-xl transition"
            >
              Select Plan
            </a>
          </div>

          {/* Quarterly (Popular) */}
          <div className="bg-zinc-900 p-8 rounded-2xl border-2 border-orange-500 flex flex-col justify-between relative">
            <span className="absolute -top-3 right-6 bg-orange-500 text-black text-xs font-extrabold px-3 py-1 rounded-full">
              MOST POPULAR
            </span>
            <div>
              <h3 className="text-xl font-bold">Quarterly (3 Months)</h3>
              <p className="text-4xl font-extrabold mt-4">₹3,999 <span className="text-sm font-normal text-zinc-400">/3 mo</span></p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Everything in Monthly</li>
                <li>✓ 1 Free Diet Consultation</li>
                <li>✓ Group Zumba & HIIT Classes</li>
              </ul>
            </div>
            <a
              href="#trial"
              onClick={(e) => scrollToSection(e, 'trial')}
              className="mt-8 block text-center bg-orange-500 hover:bg-orange-600 text-black font-bold py-3 rounded-xl transition"
            >
              Select Plan
            </a>
          </div>

          {/* Annual */}
          <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold">Annual (12 Months)</h3>
              <p className="text-4xl font-extrabold mt-4">₹11,999 <span className="text-sm font-normal text-zinc-400">/yr</span></p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Everything in Quarterly</li>
                <li>✓ 30 Days Membership Freeze</li>
                <li>✓ 2 Personal Training Sessions</li>
              </ul>
            </div>
            <a
              href="#trial"
              onClick={(e) => scrollToSection(e, 'trial')}
              className="mt-8 block text-center border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3 rounded-xl transition"
            >
              Select Plan
            </a>
          </div>
        </div>
      </section>

      {/* 5. FREE TRIAL BOOKING FORM */}
      <section id="trial" className="scroll-mt-6 max-w-xl mx-auto px-6 py-12 bg-zinc-900 rounded-3xl border border-zinc-800 mb-16">
        <h2 className="text-3xl font-bold text-center">Book Your 1-Day Free Trial</h2>
        <p className="text-zinc-400 mt-2 text-center text-sm">
          Enter your details below and our trainer will call or WhatsApp you.
        </p>

        {submitted ? (
          <div className="mt-6 bg-green-500/15 border border-green-500/40 text-green-400 rounded-2xl p-6 text-center">
            <p className="font-bold text-lg">Trial Pass Booked! 🎉</p>
            <p className="text-sm mt-1 text-zinc-300">
              We saved your request. You can walk in anytime between 5:30 AM and 10:30 PM.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="mt-4 text-xs underline text-zinc-300 cursor-pointer"
            >
              Book another trial
            </button>
          </div>
        ) : (
          <form onSubmit={handleTrialSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs text-zinc-400">Phone / WhatsApp Number</label>
                <span className="text-[11px] text-zinc-500">
                  {phone.length}/{selectedCountry.digits} digits
                </span>
              </div>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-3 text-sm shrink-0"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  maxLength={selectedCountry.digits}
                  placeholder={`${selectedCountry.digits}-digit mobile number`}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Your Fitness Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm"
              >
                <option value="Muscle Gain">Muscle Gain</option>
                <option value="Fat Loss">Fat Loss</option>
                <option value="Strength & Conditioning">Strength & Conditioning</option>
                <option value="General Fitness">General Fitness</option>
              </select>
            </div>

            {errorMsg && <p className="text-red-400 text-xs">{errorMsg}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-3.5 rounded-xl transition cursor-pointer"
            >
              {submitting ? 'Booking...' : 'Claim My 1-Day Free Trial'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-zinc-800 text-center">
          <p className="text-zinc-500 text-xs mb-3">Prefer instant chat?</p>
          <a
            href="https://wa.me/919999999999?text=Hi!%20I%20want%20to%20book%20a%20free%20gym%20trial."
            target="_blank"
            className="inline-block bg-green-500 hover:bg-green-600 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition"
          >
            Chat on WhatsApp
          </a>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="border-t border-zinc-800 py-8 text-center text-xs text-zinc-500">
        <p>© {new Date().getFullYear()} IRONCORE Gym. All rights reserved.</p>
        <Link href="/admin" className="inline-block mt-2 text-zinc-600 hover:text-zinc-300">
          Staff CRM Login →
        </Link>
      </footer>
    </main>
  );
}