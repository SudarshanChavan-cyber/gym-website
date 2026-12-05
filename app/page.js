export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white font-sans">
      {/* 1. NAVBAR */}
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto border-b border-zinc-800">
        <h1 className="text-2xl font-extrabold tracking-wider text-orange-500">
          IRON<span className="text-white">CORE</span>
        </h1>
        <div className="hidden md:flex gap-8 text-sm text-zinc-300">
          <a href="#plans" className="hover:text-orange-400">Membership</a>
          <a href="#features" className="hover:text-orange-400">Facilities</a>
          <a href="#trial" className="hover:text-orange-400">Free Trial</a>
        </div>
        <a
          href="#trial"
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
            className="bg-orange-500 hover:bg-orange-600 text-black font-bold px-7 py-3.5 rounded-xl transition"
          >
            Book 1-Day Free Trial
          </a>
          <a
            href="#plans"
            className="border border-zinc-700 hover:border-zinc-500 px-7 py-3.5 rounded-xl font-semibold transition"
          >
            View Plans
          </a>
        </div>
      </section>

      {/* 3. FACILITIES */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-6">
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
      <section id="plans" className="max-w-6xl mx-auto px-6 py-20">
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
            <a href="#trial" className="mt-8 block text-center border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3 rounded-xl transition">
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
            <a href="#trial" className="mt-8 block text-center bg-orange-500 hover:bg-orange-600 text-black font-bold py-3 rounded-xl transition">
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
            <a href="#trial" className="mt-8 block text-center border border-orange-500 text-orange-400 hover:bg-orange-500 hover:text-black font-bold py-3 rounded-xl transition">
              Select Plan
            </a>
          </div>
        </div>
      </section>

      {/* 5. FREE TRIAL CTA */}
      <section id="trial" className="max-w-3xl mx-auto px-6 py-16 text-center bg-zinc-900 rounded-3xl border border-zinc-800 mb-20">
        <h2 className="text-3xl font-bold">Ready to Start?</h2>
        <p className="text-zinc-400 mt-3">
          Walk in today or message us on WhatsApp to claim your free 1-day pass.
        </p>
        <a
          href="https://wa.me/919999999999?text=Hi!%20I%20want%20to%20book%20a%20free%20gym%20trial."
          target="_blank"
          className="inline-block mt-6 bg-green-500 hover:bg-green-600 text-black font-bold px-8 py-3.5 rounded-xl transition"
        >
          Book via WhatsApp
        </a>
      </section>
    </main>
  );
}