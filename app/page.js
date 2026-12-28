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

const FACILITIES = [
  {
    icon: '🏋️',
    title: 'Olympic Strength Zone',
    desc: 'Imported power racks, calibrated plates, and dumbbells up to 60 kg for serious lifting.',
  },
  {
    icon: '📱',
    title: 'Digital Pass & App',
    desc: 'Member mobile app for QR check-in, workout tracking, and automatic expiry reminders.',
  },
  {
    icon: '🔥',
    title: 'HIIT & Fat Loss Studio',
    desc: 'Dedicated turf zone with battle ropes, sleds, kettlebells, and daily group cardio.',
  },
  {
    icon: '🎯',
    title: '1-on-1 Personal Coaching',
    desc: 'Certified coaches guiding posture, progressive overload, and injury-free form.',
  },
  {
    icon: '🥗',
    title: 'Indian Diet Coaching',
    desc: 'Practical high-protein veg & non-veg meal plans designed around home-cooked food.',
  },
  {
    icon: '🚿',
    title: 'Steam, Shower & Lockers',
    desc: 'Sanitized shower rooms, steam bath recovery, and secure personal lockers.',
  },
];

const TRAINERS = [
  {
    name: 'Vikram Deshmukh',
    role: 'Head Strength & Conditioning Coach',
    experience: '8+ Years Exp',
    cert: 'K11 & NSCA Certified',
    clients: '420+ Clients Coached',
    rating: '4.9 ★',
    tags: ['Powerlifting', 'Muscle Gain', 'Form Fix'],
    bio: 'Specializes in strength progression, posture correction, and natural bodybuilding.',
    gradient: 'from-orange-500 to-amber-500',
  },
  {
    name: 'Sneha Kulkarni',
    role: 'Fat Loss & Women’s Fitness Coach',
    experience: '6+ Years Exp',
    cert: 'ACE Certified Trainer',
    clients: '310+ Clients Coached',
    rating: '5.0 ★',
    tags: ['Fat Loss', 'HIIT & Core', 'PCOS Fitness'],
    bio: 'Helps busy professionals & beginners lose fat sustainably without crash diets.',
    gradient: 'from-rose-500 to-orange-500',
  },
  {
    name: 'Arjun Nair',
    role: 'Sports Nutrition & Mobility Coach',
    experience: '5+ Years Exp',
    cert: 'ISSA Nutritionist',
    clients: '260+ Clients Coached',
    rating: '4.9 ★',
    tags: ['Indian Diet', 'Injury Rehab', 'Recomp'],
    bio: 'Designs affordable high-protein Indian meal plans and pain-free joint mobility routines.',
    gradient: 'from-amber-400 to-orange-600',
  },
];

const SCHEDULE = [
  { day: 'Mon / Wed / Fri', morning: '6:30 AM – Fat Burn HIIT', evening: '7:00 PM – Strength Circuit' },
  { day: 'Tue / Thu', morning: '7:00 AM – Core & Mobility', evening: '7:30 PM – Zumba & Cardio' },
  { day: 'Saturday', morning: '8:00 AM – Full Body Bootcamp', evening: '6:00 PM – Open PR Lifting' },
];

const RESULTS = [
  {
    name: 'Rohan P.',
    badge: '-14 kg in 4 Months',
    quote:
      'The coaches fixed my diet without crazy restrictions and kept me accountable every week.',
  },
  {
    name: 'Priya S.',
    badge: 'PCOS & Strength Goal',
    quote:
      'Clean gym, safe environment, and the mobile app workout checklist keeps me consistent.',
  },
  {
    name: 'Karan M.',
    badge: '+7 kg Lean Muscle',
    quote:
      'Best equipment in the area and zero crowding issues thanks to organized batch slots.',
  },
];

const FAQS = [
  {
    q: 'Can I take a 1-day free trial before joining?',
    a: 'Yes! Book your free pass below and walk in anytime between 5:30 AM and 10:30 PM.',
  },
  {
    q: 'Is trainer guidance included in regular membership?',
    a: 'General floor coaching and form guidance are included. 1-on-1 personal training is optional.',
  },
  {
    q: 'Do you have separate ladies hours or female coaches?',
    a: 'Yes, we have dedicated female coaches and a Ladies Special Slot from 10:00 AM – 1:00 PM.',
  },
  {
    q: 'How does the Mobile App Digital Pass work?',
    a: 'Once registered at reception, enter your phone number in the IRONCORE app to unlock your QR pass & workout tracker.',
  },
];

export default function Home() {
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('Muscle Gain');
  const [selectedPlan, setSelectedPlan] = useState('');
  const [selectedCoach, setSelectedCoach] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // BMI Calculator State
  const [heightCm, setHeightCm] = useState('172');
  const [weightKg, setWeightKg] = useState('72');

  const hMeters = (Number(heightCm) || 0) / 100;
  const wNum = Number(weightKg) || 0;
  const bmi = hMeters > 0.5 && wNum > 20 ? (wNum / (hMeters * hMeters)).toFixed(1) : null;
  const bmiNum = bmi ? Number(bmi) : 0;
  const bmiCategory =
    !bmi
      ? null
      : bmiNum < 18.5
      ? { label: 'Underweight', color: 'text-blue-400', tip: 'Focus on calorie surplus + heavy compound lifts.' }
      : bmiNum < 25
      ? { label: 'Fit / Healthy', color: 'text-green-400', tip: 'Great base! Focus on lean muscle & body recomposition.' }
      : bmiNum < 30
      ? { label: 'Overweight', color: 'text-yellow-400', tip: '400 kcal deficit + 10k steps + 4x/week strength training.' }
      : { label: 'High Fat %', color: 'text-red-400', tip: 'Start with low-impact cardio, protein focus & guided coaching.' };
  const estMaintenance = wNum > 20 ? Math.round(wNum * 31) : 0;

  const selectedCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  function scrollToSection(e, id) {
    if (e) e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleSelectPlan(planTitle) {
    setSelectedPlan(planTitle);
    scrollToSection(null, 'trial');
  }

  function handleSelectCoach(coachName) {
    setSelectedCoach(coachName);
    scrollToSection(null, 'trial');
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
    const extras = [selectedPlan, selectedCoach ? `Coach: ${selectedCoach}` : '']
      .filter(Boolean)
      .join(' • ');
    const goalText = extras ? `${goal} (${extras})` : goal;

    const { error } = await supabase
      .from('trial_leads')
      .insert([{ name: name.trim(), phone: fullPhone, goal: goalText }]);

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
    <main className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-orange-500 selection:text-black">
      {/* 1. STICKY NAVBAR */}
      <header className="sticky top-0 z-40 bg-zinc-950/85 backdrop-blur-md border-b border-zinc-800/80">
        <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
          <a href="#" className="text-2xl font-black tracking-wider text-orange-500">
            IRON<span className="text-white">CORE</span>
          </a>
          <div className="hidden md:flex gap-7 text-sm text-zinc-300 font-medium">
            <a href="#features" onClick={(e) => scrollToSection(e, 'features')} className="hover:text-orange-400 transition">
              Facilities
            </a>
            <a href="#trainers" onClick={(e) => scrollToSection(e, 'trainers')} className="hover:text-orange-400 transition">
              Trainers
            </a>
            <a href="#bmi" onClick={(e) => scrollToSection(e, 'bmi')} className="hover:text-orange-400 transition">
              BMI Tool
            </a>
            <a href="#plans" onClick={(e) => scrollToSection(e, 'plans')} className="hover:text-orange-400 transition">
              Plans
            </a>
            <a href="#location" onClick={(e) => scrollToSection(e, 'location')} className="hover:text-orange-400 transition">
              Timings
            </a>
          </div>
          <a
            href="#trial"
            onClick={(e) => scrollToSection(e, 'trial')}
            className="bg-orange-500 hover:bg-orange-600 text-black font-bold px-5 py-2.5 rounded-xl text-sm transition shadow-lg shadow-orange-500/20"
          >
            Free Trial
          </a>
        </nav>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(249,115,22,0.18),transparent_55%)] pointer-events-none" />
        <div className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center relative">
          <span className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-700/80 text-orange-400 text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Open 5:30 AM – 10:30 PM Daily • Full AC Floor
          </span>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black mt-7 leading-[1.08] tracking-tight">
            BUILD STRENGTH. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-500">
              TRANSFORM YOUR BODY.
            </span>
          </h1>

          <p className="text-zinc-400 max-w-2xl mx-auto mt-6 text-base md:text-lg leading-relaxed">
            Olympic-grade equipment, certified strength &amp; fat-loss coaches, and our dedicated
            <span className="text-zinc-200 font-semibold"> IRONCORE Member App</span> for smart
            check-ins, daily workout tracking, and nutrition guidance.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <a
              href="#trial"
              onClick={(e) => scrollToSection(e, 'trial')}
              className="bg-orange-500 hover:bg-orange-600 text-black font-extrabold px-8 py-4 rounded-2xl transition shadow-xl shadow-orange-500/20"
            >
              Book 1-Day Free Trial →
            </a>
            <a
              href="#plans"
              onClick={(e) => scrollToSection(e, 'plans')}
              className="bg-zinc-900 border border-zinc-700 hover:border-zinc-500 px-8 py-4 rounded-2xl font-bold transition"
            >
              Explore Memberships
            </a>
          </div>

          {/* Trust Stats Bar */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto bg-zinc-900/70 border border-zinc-800 rounded-3xl p-6">
            <div>
              <p className="text-2xl md:text-3xl font-black text-orange-400">1,200+</p>
              <p className="text-xs text-zinc-400 mt-1">Members Transformed</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-black text-white">8,000+</p>
              <p className="text-xs text-zinc-400 mt-1">Sq. Ft. Training Floor</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-black text-white">12+</p>
              <p className="text-xs text-zinc-400 mt-1">Certified Coaches</p>
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-black text-green-400">4.9 ★</p>
              <p className="text-xs text-zinc-400 mt-1">Google Member Rating</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FACILITIES & PROGRAMS */}
      <section id="features" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Why Choose Us</p>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-2">World-Class Training Facilities</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FACILITIES.map((item) => (
            <div
              key={item.title}
              className="bg-zinc-900/90 p-7 rounded-2xl border border-zinc-800 hover:border-orange-500/40 transition"
            >
              <div className="w-12 h-12 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-2xl">
                {item.icon}
              </div>
              <h3 className="text-lg font-bold text-white mt-4">{item.title}</h3>
              <p className="text-zinc-400 mt-2 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. PRO GYM TRAINER CARDS */}
      <section id="trainers" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-16 border-t border-zinc-900">
        <div className="text-center mb-12">
          <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Expert Coaching Team</p>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-2">Meet Your Certified Trainers</h2>
          <p className="text-zinc-400 text-sm mt-2">
            Pick a coach below to book a free 1-day trial session with them.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-7">
          {TRAINERS.map((t) => (
            <div
              key={t.name}
              className="bg-zinc-900 border border-zinc-800 hover:border-orange-500/50 rounded-3xl p-6 flex flex-col justify-between transition shadow-lg"
            >
              <div>
                {/* Top Row: Avatar + Rating & Exp */}
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${t.gradient} text-black font-black text-2xl flex items-center justify-center shadow-lg`}
                  >
                    {t.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-orange-500/15 border border-orange-500/30 text-orange-300 text-xs font-extrabold px-3 py-1 rounded-full">
                      {t.experience}
                    </span>
                    <p className="text-xs text-green-400 font-bold mt-1.5">{t.rating} • Verified</p>
                  </div>
                </div>

                {/* Name & Role */}
                <h3 className="text-xl font-extrabold text-white mt-5">{t.name}</h3>
                <p className="text-orange-400 text-sm font-semibold">{t.role}</p>

                {/* Certification & Clients */}
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-zinc-300">
                  <span className="bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                    🏅 {t.cert}
                  </span>
                  <span className="bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                    👥 {t.clients}
                  </span>
                </div>

                <p className="text-zinc-400 text-xs mt-4 leading-relaxed">{t.bio}</p>

                {/* Specialty Tags */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {t.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] bg-zinc-800/80 text-zinc-200 px-2.5 py-1 rounded-md font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleSelectCoach(t.name)}
                className="mt-6 w-full bg-zinc-950 hover:bg-orange-500 text-orange-400 hover:text-black border border-orange-500/40 font-bold py-3 rounded-xl text-xs transition cursor-pointer"
              >
                Book Trial with {t.name.split(' ')[0]} →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. INTERACTIVE BMI & CALORIE CALCULATOR */}
      <section id="bmi" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-16 border-t border-zinc-900">
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 rounded-3xl p-8 md:p-10 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Free Fitness Tool</p>
            <h2 className="text-3xl font-extrabold mt-2">Check Your BMI &amp; Daily Calories</h2>
            <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
              Know your numbers instantly. Walk in for a free body composition check and custom Indian diet chart.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Weight (kg)</label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm font-bold"
                />
              </div>
            </div>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6">
            {bmi && bmiCategory ? (
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-zinc-400 text-xs uppercase">Your BMI Score</p>
                    <p className="text-4xl font-black text-white mt-1">{bmi}</p>
                  </div>
                  <span className={`text-sm font-extrabold ${bmiCategory.color}`}>
                    {bmiCategory.label}
                  </span>
                </div>

                <div className="mt-5 pt-5 border-t border-zinc-800 grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-zinc-900 rounded-xl p-3">
                    <p className="text-zinc-400">Fat Loss Target</p>
                    <p className="text-lg font-extrabold text-orange-400 mt-0.5">
                      {Math.max(1200, estMaintenance - 450)} kcal/day
                    </p>
                  </div>
                  <div className="bg-zinc-900 rounded-xl p-3">
                    <p className="text-zinc-400">Muscle Gain Target</p>
                    <p className="text-lg font-extrabold text-green-400 mt-0.5">
                      {estMaintenance + 300} kcal/day
                    </p>
                  </div>
                </div>

                <p className="text-zinc-400 text-xs mt-4">💡 {bmiCategory.tip}</p>
              </div>
            ) : (
              <p className="text-zinc-500 text-sm">Enter valid height &amp; weight to calculate.</p>
            )}
          </div>
        </div>
      </section>

      {/* 6. WEEKLY BATCHES & MEMBER RESULTS */}
      <section id="results" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-16 border-t border-zinc-900 space-y-16">
        <div>
          <div className="text-center mb-10">
            <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Group Sessions</p>
            <h2 className="text-3xl font-extrabold mt-2">Weekly Class Schedule</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {SCHEDULE.map((s) => (
              <div key={s.day} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                <p className="text-orange-400 font-extrabold text-sm">{s.day}</p>
                <p className="text-white text-sm font-semibold mt-3">🌅 {s.morning}</p>
                <p className="text-zinc-300 text-sm font-semibold mt-2">🌙 {s.evening}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-center mb-10">
            <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Real Progress</p>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-2">Member Transformations</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {RESULTS.map((r) => (
              <div key={r.name} className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <span className="inline-block bg-green-500/15 text-green-400 text-xs font-bold px-3 py-1 rounded-full">
                    {r.badge}
                  </span>
                  <p className="text-zinc-300 text-sm mt-4 leading-relaxed">&ldquo;{r.quote}&rdquo;</p>
                </div>
                <p className="text-zinc-400 text-xs font-bold mt-6">— {r.name}, IRONCORE Member</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. MEMBERSHIP PLANS */}
      <section id="plans" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-20 border-t border-zinc-900">
        <div className="text-center mb-12">
          <p className="text-orange-400 text-xs font-bold uppercase tracking-widest">Transparent Pricing</p>
          <h2 className="text-3xl md:text-4xl font-extrabold mt-2">Membership Plans</h2>
          <p className="text-zinc-400 text-sm mt-2">Zero hidden charges. Free 1-day trial before you join.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-zinc-900 p-8 rounded-3xl border border-zinc-800 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold">Monthly</h3>
              <p className="text-4xl font-black mt-4">
                ₹1,499 <span className="text-sm font-normal text-zinc-400">/mo</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Full Gym &amp; Cardio Access</li>
                <li>✓ Mobile App Digital Pass</li>
                <li>✓ Workout Split Tracker</li>
                <li>✓ Locker Facility</li>
              </ul>
            </div>
            <button
              onClick={() => handleSelectPlan('Monthly - ₹1,499')}
              className="mt-8 w-full border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3.5 rounded-xl transition cursor-pointer"
            >
              Select Monthly
            </button>
          </div>

          <div className="bg-zinc-900 p-8 rounded-3xl border-2 border-orange-500 flex flex-col justify-between relative shadow-xl shadow-orange-500/10">
            <span className="absolute -top-3.5 right-6 bg-orange-500 text-black text-xs font-black px-3.5 py-1 rounded-full">
              MOST POPULAR
            </span>
            <div>
              <h3 className="text-xl font-bold">Quarterly (3 Months)</h3>
              <p className="text-4xl font-black mt-4">
                ₹3,999 <span className="text-sm font-normal text-zinc-400">/3 mo</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Everything in Monthly</li>
                <li>✓ 1 Free Diet Consultation</li>
                <li>✓ Group Zumba &amp; HIIT Classes</li>
                <li>✓ Body Composition Check</li>
              </ul>
            </div>
            <button
              onClick={() => handleSelectPlan('Quarterly - ₹3,999')}
              className="mt-8 w-full bg-orange-500 hover:bg-orange-600 text-black font-extrabold py-3.5 rounded-xl transition cursor-pointer"
            >
              Select Quarterly
            </button>
          </div>

          <div className="bg-zinc-900 p-8 rounded-3xl border border-zinc-800 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold">Annual (12 Months)</h3>
              <p className="text-4xl font-black mt-4">
                ₹11,999 <span className="text-sm font-normal text-zinc-400">/yr</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                <li>✓ Everything in Quarterly</li>
                <li>✓ 30 Days Membership Freeze</li>
                <li>✓ 2 Personal Training Sessions</li>
                <li>✓ Priority Morning/Evening Support</li>
              </ul>
            </div>
            <button
              onClick={() => handleSelectPlan('Annual - ₹11,999')}
              className="mt-8 w-full border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3.5 rounded-xl transition cursor-pointer"
            >
              Select Annual
            </button>
          </div>
        </div>
      </section>

      {/* 8. FREE TRIAL BOOKING FORM */}
      <section id="trial" className="scroll-mt-20 px-6 py-8">
        <div className="max-w-xl mx-auto p-8 bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl">
          <h2 className="text-3xl font-extrabold text-center">Book Your 1-Day Free Trial</h2>
          <p className="text-zinc-400 mt-2 text-center text-sm">
            Experience the gym floor &amp; meet our trainers before deciding.
          </p>

          {(selectedPlan || selectedCoach) && (
            <div className="mt-4 space-y-2">
              {selectedPlan && (
                <div className="bg-orange-500/15 border border-orange-500/40 rounded-xl px-4 py-2 flex items-center justify-between text-xs text-orange-300">
                  <span>Selected Plan: <strong>{selectedPlan}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedPlan('')}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}
              {selectedCoach && (
                <div className="bg-green-500/15 border border-green-500/40 rounded-xl px-4 py-2 flex items-center justify-between text-xs text-green-300">
                  <span>Preferred Coach: <strong>{selectedCoach}</strong></span>
                  <button
                    type="button"
                    onClick={() => setSelectedCoach('')}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          )}

          {submitted ? (
            <div className="mt-6 bg-green-500/15 border border-green-500/40 text-green-400 rounded-2xl p-6 text-center">
              <p className="font-bold text-lg">Trial Pass Booked! 🎉</p>
              <p className="text-sm mt-1 text-zinc-300">
                Our team received your request. Walk in anytime between 5:30 AM and 10:30 PM!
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
                  <option value="Strength & Conditioning">Strength &amp; Conditioning</option>
                  <option value="General Fitness">General Fitness</option>
                </select>
              </div>

              {errorMsg && <p className="text-red-400 text-xs">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-orange-500 hover:bg-orange-600 text-black font-extrabold py-3.5 rounded-xl transition cursor-pointer"
              >
                {submitting ? 'Booking...' : 'Claim My 1-Day Free Trial'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-zinc-800 text-center">
            <p className="text-zinc-500 text-xs mb-3">Prefer instant WhatsApp chat?</p>
            <a
              href="https://wa.me/919999999999?text=Hi!%20I%20want%20to%20book%20a%20free%20gym%20trial."
              target="_blank"
              className="inline-block bg-green-500 hover:bg-green-600 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* 9. FAQ SECTION */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <h2 className="text-2xl md:text-3xl font-extrabold text-center mb-8">Frequently Asked Questions</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {FAQS.map((f) => (
            <div key={f.q} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="font-bold text-sm text-orange-400">{f.q}</h3>
              <p className="text-zinc-400 text-xs mt-2 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. TIMINGS, LOCATION & FOOTER */}
      <section id="location" className="scroll-mt-20 max-w-6xl mx-auto px-6 py-14 border-t border-zinc-800 grid md:grid-cols-3 gap-8 text-sm">
        <div>
          <h3 className="text-xl font-black text-orange-500">
            IRON<span className="text-white">CORE</span>
          </h3>
          <p className="text-zinc-400 mt-3 text-xs leading-relaxed">
            Built for serious progress, clean training spaces, and smart digital member tracking.
          </p>
        </div>

        <div>
          <h4 className="font-bold text-white mb-2">Gym Timings</h4>
          <p className="text-zinc-400 text-xs">Mon – Sat: 5:30 AM – 10:30 PM</p>
          <p className="text-zinc-400 text-xs mt-1">Sunday: 7:00 AM – 12:00 PM</p>
          <p className="text-orange-400 text-xs mt-2 font-semibold">Ladies Special Slot: 10 AM – 1 PM</p>
        </div>

        <div>
          <h4 className="font-bold text-white mb-2">Visit Us</h4>
          <p className="text-zinc-400 text-xs">2nd Floor, Fitness Plaza, Main Road</p>
          <p className="text-zinc-400 text-xs mt-1">Call / WhatsApp: +91 99999 99999</p>
        </div>
      </section>

      <footer className="border-t border-zinc-900 py-6 text-center text-xs text-zinc-500">
        <p>© {new Date().getFullYear()} IRONCORE Gym. All rights reserved.</p>
        <Link href="/admin" className="inline-block mt-2 text-zinc-500 hover:text-orange-400 transition">
          Staff CRM Login →
        </Link>
      </footer>

      {/* FLOATING WHATSAPP BUTTON */}
      <a
        href="https://wa.me/919999999999?text=Hi!%20I%20want%20to%20know%20about%20gym%20memberships."
        target="_blank"
        className="fixed bottom-5 right-5 z-40 bg-green-500 hover:bg-green-600 text-black font-extrabold px-4 py-3 rounded-full shadow-xl text-xs transition"
      >
        💬 WhatsApp Gym
      </a>
    </main>
  );
}