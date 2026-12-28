'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabase';

const GYM_UPI_ID = 'ironcore@upi';
const GYM_NAME = 'IRONCORE Gym';
const STORAGE_PHONE_KEY = 'ironcore_web_pass_phone';
const STORAGE_WORKOUT_KEY = 'ironcore_web_workouts';

const RENEWAL_PLANS = [
  { name: 'Monthly', days: 30, price: 1499 },
  { name: 'Quarterly', days: 90, price: 3999 },
  { name: 'Annual', days: 365, price: 11999 },
];

const WORKOUT_PLANS = {
  Push: {
    title: 'Chest, Shoulders & Triceps',
    exercises: [
      { id: 'push-1', name: 'Barbell Bench Press', sets: '4 sets × 8–10 reps' },
      { id: 'push-2', name: 'Incline Dumbbell Press', sets: '3 sets × 10–12 reps' },
      { id: 'push-3', name: 'Overhead Shoulder Press', sets: '3 sets × 10 reps' },
      { id: 'push-4', name: 'Dumbbell Lateral Raises', sets: '4 sets × 15 reps' },
      { id: 'push-5', name: 'Cable Tricep Pushdowns', sets: '3 sets × 12–15 reps' },
    ],
  },
  Pull: {
    title: 'Back, Rear Delts & Biceps',
    exercises: [
      { id: 'pull-1', name: 'Lat Pulldown / Pull-Ups', sets: '4 sets × 10–12 reps' },
      { id: 'pull-2', name: 'Seated Cable Row', sets: '3 sets × 10–12 reps' },
      { id: 'pull-3', name: 'Single-Arm Dumbbell Row', sets: '3 sets × 10 reps/side' },
      { id: 'pull-4', name: 'Face Pulls', sets: '3 sets × 15 reps' },
      { id: 'pull-5', name: 'Barbell Bicep Curls', sets: '3 sets × 12 reps' },
    ],
  },
  Legs: {
    title: 'Quads, Hamstrings & Core',
    exercises: [
      { id: 'legs-1', name: 'Barbell Squats', sets: '4 sets × 8–10 reps' },
      { id: 'legs-2', name: 'Leg Press', sets: '3 sets × 12 reps' },
      { id: 'legs-3', name: 'Romanian Deadlifts', sets: '3 sets × 10 reps' },
      { id: 'legs-4', name: 'Standing Calf Raises', sets: '4 sets × 15 reps' },
      { id: 'legs-5', name: 'Plank Hold', sets: '3 sets × 45–60 sec' },
    ],
  },
  HIIT: {
    title: 'Fat Loss & Conditioning',
    exercises: [
      { id: 'hiit-1', name: 'Treadmill Incline Walk', sets: '15 mins (Speed 5.5)' },
      { id: 'hiit-2', name: 'Kettlebell Swings', sets: '4 sets × 20 reps' },
      { id: 'hiit-3', name: 'Battle Ropes', sets: '4 rounds × 30 sec' },
      { id: 'hiit-4', name: 'Burpees / Mountain Climbers', sets: '3 sets × 15 reps' },
    ],
  },
};

function formatElapsedHMS(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function WebMemberPass() {
  const [tab, setTab] = useState('pass');
  const [phoneInput, setPhoneInput] = useState('');
  const [member, setMember] = useState(null);
  const [liveStatus, setLiveStatus] = useState({
    active_checkin_id: null,
    active_checkin_at: null,
    monthly_visits: 0,
    pending_upi_utr: null,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showIosTip, setShowIosTip] = useState(true);

  const [upiPlan, setUpiPlan] = useState(RENEWAL_PLANS[0]);
  const [utrInput, setUtrInput] = useState('');
  const [upiSubmitting, setUpiSubmitting] = useState(false);
  const [upiMsg, setUpiMsg] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [selectedSplit, setSelectedSplit] = useState('Push');
  const [completedIds, setCompletedIds] = useState([]);

  async function refreshLiveStatus(cleanPhone) {
    const { data, error } = await supabase.rpc('get_member_live_status', {
      p_phone: cleanPhone,
    });
    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setLiveStatus({
          active_checkin_id: row.active_checkin_id ?? null,
          active_checkin_at: row.active_checkin_at ?? null,
          monthly_visits: Number(row.monthly_visits) || 0,
          pending_upi_utr: row.pending_upi_utr ?? null,
        });
      }
    }
  }

  async function fetchMemberPass(phoneToFind, silent = false) {
    const cleanPhone = phoneToFind.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      setLoading(false);
      return;
    }

    if (!silent) setLoading(true);
    setErrorMsg('');

    const { data, error } = await supabase.rpc('get_member_pass', {
      p_phone: cleanPhone,
    });

    if (error) {
      setLoading(false);
      setErrorMsg('Connection error: ' + error.message);
      return;
    }

    const found = Array.isArray(data) ? data[0] : data;
    if (!found) {
      setLoading(false);
      setErrorMsg('No membership found for this number. Ask reception to add you in Admin.');
      setMember(null);
      localStorage.removeItem(STORAGE_PHONE_KEY);
      return;
    }

    setMember(found);
    localStorage.setItem(STORAGE_PHONE_KEY, cleanPhone);
    await refreshLiveStatus(cleanPhone);
    setLoading(false);
  }

  useEffect(() => {
    const savedPhone = localStorage.getItem(STORAGE_PHONE_KEY);
    const savedWorkouts = localStorage.getItem(STORAGE_WORKOUT_KEY);
    if (savedWorkouts) {
      try {
        setCompletedIds(JSON.parse(savedWorkouts));
      } catch {}
    }
    if (savedPhone) {
      setPhoneInput(savedPhone);
      fetchMemberPass(savedPhone);
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!liveStatus.active_checkin_at) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [liveStatus.active_checkin_at]);

  useEffect(() => {
    if (!member) return;
    const cleanPhone = member.phone.replace(/\D/g, '').slice(-10);
    const sync = setInterval(() => fetchMemberPass(cleanPhone, true), 15000);
    return () => clearInterval(sync);
  }, [member?.phone]);

  async function handleSelfCheckOut() {
    if (!member) return;
    const cleanPhone = member.phone.replace(/\D/g, '').slice(-10);
    await supabase.rpc('checkout_member_by_phone', { p_phone: cleanPhone });
    await refreshLiveStatus(cleanPhone);
  }

  async function handleSubmitUtr(e) {
    e.preventDefault();
    if (!member) return;
    const cleanUtr = utrInput.trim();
    if (cleanUtr.length < 6) {
      setUpiMsg('Please enter a valid UPI Reference / UTR number.');
      return;
    }

    setUpiSubmitting(true);
    setUpiMsg('');
    const cleanPhone = member.phone.replace(/\D/g, '').slice(-10);

    const { error } = await supabase.rpc('submit_upi_request', {
      p_phone: cleanPhone,
      p_plan_name: upiPlan.name,
      p_amount: upiPlan.price,
      p_utr: cleanUtr,
    });

    setUpiSubmitting(false);
    if (error) {
      setUpiMsg('Error: ' + error.message);
    } else {
      setUtrInput('');
      setUpiMsg('✅ Submitted! Reception will verify and extend your plan shortly.');
      await refreshLiveStatus(cleanPhone);
    }
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_PHONE_KEY);
    setMember(null);
    setPhoneInput('');
    setErrorMsg('');
  }

  function toggleExercise(id) {
    const updated = completedIds.includes(id)
      ? completedIds.filter((i) => i !== id)
      : [...completedIds, id];
    setCompletedIds(updated);
    localStorage.setItem(STORAGE_WORKOUT_KEY, JSON.stringify(updated));
  }

  function getDaysLeft(dateStr) {
    if (!dateStr) return 0;
    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const [ey, em, ed] = String(dateStr).slice(0, 10).split('-').map(Number);
    return Math.round((new Date(ey, em - 1, ed) - new Date(ty, tm - 1, td)) / 86400000);
  }

  if (loading && !member) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center">
        Loading IRONCORE Pass...
      </main>
    );
  }

  if (!member) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full">
          <h1 className="text-4xl font-black text-orange-500 text-center tracking-wider">
            IRON<span className="text-white">CORE</span>
          </h1>
          <p className="text-zinc-400 text-xs text-center tracking-[0.25em] mt-1 mb-8">
            iOS &amp; WEB MEMBER PASS
          </p>

          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
            <h2 className="text-xl font-bold">Sign In with Mobile</h2>
            <p className="text-zinc-400 text-xs mt-1 mb-5">
              Enter your 10-digit registered gym phone number.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchMemberPass(phoneInput);
              }}
              className="space-y-4"
            >
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-2xl px-4 py-3.5 text-base"
              />
              {errorMsg && <p className="text-red-400 text-xs">{errorMsg}</p>}
              <button
                type="submit"
                className="w-full bg-orange-500 hover:bg-orange-600 text-black font-extrabold py-3.5 rounded-2xl text-sm cursor-pointer"
              >
                Open My Gym Pass
              </button>
            </form>
          </div>

          {showIosTip && (
            <div className="mt-5 bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 text-xs text-zinc-300 flex items-start justify-between gap-3">
              <p>
                📱 <strong>iPhone Users:</strong> Tap <strong>Share (⬆️)</strong> in Safari →{' '}
                <strong>Add to Home Screen</strong> to install like an App Store app!
              </p>
              <button onClick={() => setShowIosTip(false)} className="text-zinc-500">
                ✕
              </button>
            </div>
          )}

          <div className="text-center mt-6">
            <Link href="/" className="text-xs text-zinc-500 hover:text-white">
              ← Back to Gym Website
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const daysLeft = getDaysLeft(member.expiry_date);
  const isExpired = daysLeft < 0;
  const isExpiringSoon = daysLeft >= 0 && daysLeft <= 3;
  const dueAmount = Math.max(
    0,
    (Number(member.total_fee) || Number(member.amount_paid) || 0) -
      (Number(member.amount_paid) || 0)
  );

  const activeElapsedSec = liveStatus.active_checkin_at
    ? Math.max(0, (nowMs - new Date(liveStatus.active_checkin_at).getTime()) / 1000)
    : 0;
  const isOver2Hours = activeElapsedSec >= 7200;
  const isNear2Hours = activeElapsedSec >= 6300 && activeElapsedSec < 7200;
  const sessionPct = Math.min(100, Math.round((activeElapsedSec / 7200) * 100));

  const currentWorkout = WORKOUT_PLANS[selectedSplit];
  const workoutDoneCount = currentWorkout.exercises.filter((ex) =>
    completedIds.includes(ex.id)
  ).length;

  return (
    <main className="min-h-screen bg-zinc-950 text-white pb-24 font-sans">
      <div className="max-w-md mx-auto p-5">
        <div className="flex items-center justify-between mb-5">
          <span className="text-xl font-black text-orange-500">
            IRON<span className="text-white">CORE</span>
          </span>
          <button
            onClick={handleLogout}
            className="text-xs border border-zinc-700 px-3 py-1.5 rounded-xl text-zinc-300 cursor-pointer"
          >
            Switch Account
          </button>
        </div>

        {showIosTip && (
          <div className="mb-4 bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-[11px] text-zinc-300 flex items-center justify-between gap-2">
            <span>
              🍏 <strong>iPhone Tip:</strong> Safari Share (⬆️) → <strong>Add to Home Screen</strong>
            </span>
            <button onClick={() => setShowIosTip(false)} className="text-zinc-500">✕</button>
          </div>
        )}

        {tab === 'pass' ? (
          <div className="space-y-4">
            {(isExpiringSoon || isExpired) && (
              <div
                className={`rounded-2xl p-4 border ${
                  isExpired
                    ? 'bg-red-500/15 border-red-500/50'
                    : 'bg-yellow-500/15 border-yellow-500/50'
                }`}
              >
                <p className="font-extrabold text-sm">
                  {isExpired
                    ? '❌ Membership Expired!'
                    : daysLeft === 0
                    ? '⏰ Membership Ends Today!'
                    : `⏰ Membership Ending in ${daysLeft} Day${daysLeft === 1 ? '' : 's'}!`}
                </p>
                <p className="text-xs text-zinc-300 mt-1">
                  Renew instantly below via UPI (₹0 fee) or at the gym reception.
                </p>
              </div>
            )}

            {liveStatus.active_checkin_at && (
              <div
                className={`rounded-2xl p-4 border ${
                  isOver2Hours
                    ? 'bg-red-500/20 border-red-500'
                    : isNear2Hours
                    ? 'bg-yellow-500/15 border-yellow-500/50'
                    : 'bg-green-500/10 border-green-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-black ${
                      isOver2Hours
                        ? 'text-red-400 animate-pulse'
                        : isNear2Hours
                        ? 'text-yellow-300'
                        : 'text-green-400'
                    }`}
                  >
                    {isOver2Hours
                      ? '⏰ 2 HOURS COMPLETED — TIME TO LEAVE'
                      : isNear2Hours
                      ? '⚠️ ALMOST 2 HOURS — WRAP UP'
                      : '🟢 ACTIVE GYM SESSION'}
                  </span>
                  <span className="font-mono font-black text-lg">
                    {formatElapsedHMS(activeElapsedSec)}
                  </span>
                </div>

                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden mt-2.5">
                  <div
                    style={{ width: `${sessionPct}%` }}
                    className={`h-full rounded-full ${
                      isOver2Hours ? 'bg-red-500' : isNear2Hours ? 'bg-yellow-400' : 'bg-green-500'
                    }`}
                  />
                </div>

                <p className="text-xs text-zinc-300 mt-2">
                  {isOver2Hours
                    ? 'You completed 2 hours in the gym. Please finish your last set so other members can train.'
                    : 'Recommended max session duration: 2 hours.'}
                </p>

                <button
                  onClick={handleSelfCheckOut}
                  className="mt-3 w-full bg-zinc-800 hover:bg-zinc-700 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  I Left the Gym (Check Out ✓)
                </button>
              </div>
            )}

            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 text-center">
              <p className="text-[11px] font-extrabold text-orange-400 tracking-[0.2em]">
                MEMBER CHECK-IN PASS
              </p>
              <h2 className="text-2xl font-black mt-1">{member.full_name}</h2>
              <span
                className={`inline-block mt-2 mb-5 text-xs font-extrabold px-3.5 py-1 rounded-full ${
                  isExpired
                    ? 'bg-red-500/20 text-red-400'
                    : isExpiringSoon
                    ? 'bg-yellow-500/20 text-yellow-300'
                    : 'bg-green-500/20 text-green-400'
                }`}
              >
                {isExpired
                  ? 'EXPIRED'
                  : daysLeft === 0
                  ? 'EXPIRES TODAY'
                  : `ACTIVE • ${daysLeft} DAYS LEFT`}
              </span>

              <div className="bg-white p-4 rounded-2xl inline-block">
                <QRCodeSVG value={member.qr_code_id || 'IRON-000000'} size={175} />
              </div>

              <p className="font-mono text-sm font-bold text-zinc-300 mt-3 tracking-widest">
                {member.qr_code_id}
              </p>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Plan</span>
                <span className="font-bold">{member.plan_name}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-2.5">
                <span className="text-zinc-400">Expires On</span>
                <span className="font-bold">{member.expiry_date}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-800 pt-2.5">
                <span className="text-zinc-400">Visits This Month</span>
                <span className="font-extrabold text-orange-400">🔥 {liveStatus.monthly_visits} days</span>
              </div>
              {dueAmount > 0 && (
                <div className="flex justify-between border-t border-zinc-800 pt-2.5">
                  <span className="text-zinc-400">Fee Balance Due</span>
                  <span className="font-extrabold text-red-400">₹{dueAmount}</span>
                </div>
              )}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="font-bold text-orange-400 text-sm">💳 Renew via UPI (₹0 Gateway Fee)</h3>

              {liveStatus.pending_upi_utr ? (
                <div className="mt-3 bg-yellow-500/15 border border-yellow-500/40 rounded-xl p-3 text-xs text-yellow-200">
                  ⏳ <strong>Verification Pending!</strong> Your UTR{' '}
                  <span className="font-mono font-bold">{liveStatus.pending_upi_utr}</span> is waiting
                  for reception approval.
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {RENEWAL_PLANS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setUpiPlan(p)}
                        className={`p-2 rounded-xl border text-center cursor-pointer ${
                          upiPlan.name === p.name
                            ? 'bg-orange-500 text-black border-orange-500 font-extrabold'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        <p className="text-xs">{p.name}</p>
                        <p className="text-xs font-bold">₹{p.price}</p>
                      </button>
                    ))}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="text-zinc-400">Pay ₹{upiPlan.price} to UPI ID:</p>
                      <p className="font-mono font-bold text-white mt-0.5">{GYM_UPI_ID}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(GYM_UPI_ID);
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }}
                      className="bg-zinc-800 px-3 py-1.5 rounded-lg font-bold cursor-pointer"
                    >
                      {copiedUpi ? 'Copied ✓' : 'Copy'}
                    </button>
                  </div>

                  <a
                    href={`upi://pay?pa=${encodeURIComponent(GYM_UPI_ID)}&pn=${encodeURIComponent(
                      GYM_NAME
                    )}&am=${upiPlan.price}&cu=INR&tn=${encodeURIComponent(
                      `${member.qr_code_id} ${upiPlan.name}`
                    )}`}
                    className="block text-center bg-green-500 hover:bg-green-600 text-black font-extrabold py-2.5 rounded-xl text-xs"
                  >
                    Open GPay / PhonePe / Paytm (₹{upiPlan.price})
                  </a>

                  <form onSubmit={handleSubmitUtr} className="space-y-2 pt-2 border-t border-zinc-800">
                    <label className="block text-[11px] text-zinc-400">
                      After paying, enter your 12-digit UPI Ref / UTR No.:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                        placeholder="e.g. 412345678901"
                        className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-mono"
                      />
                      <button
                        type="submit"
                        disabled={upiSubmitting}
                        className="bg-orange-500 text-black font-extrabold px-4 py-2 rounded-xl text-xs cursor-pointer"
                      >
                        {upiSubmitting ? '...' : 'Submit'}
                      </button>
                    </div>
                    {upiMsg && <p className="text-xs text-green-400">{upiMsg}</p>}
                  </form>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Today&apos;s Workout Split</h2>
              <button
                onClick={() => {
                  setCompletedIds([]);
                  localStorage.removeItem(STORAGE_WORKOUT_KEY);
                }}
                className="text-xs border border-zinc-700 px-3 py-1 rounded-lg text-zinc-300 cursor-pointer"
              >
                Reset
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {Object.keys(WORKOUT_PLANS).map((split) => (
                <button
                  key={split}
                  onClick={() => setSelectedSplit(split)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedSplit === split
                      ? 'bg-orange-500 text-black'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                  }`}
                >
                  {split}
                </button>
              ))}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
              <div className="flex justify-between text-xs mb-2">
                <span className="font-bold">{currentWorkout.title}</span>
                <span className="text-orange-400 font-bold">
                  {workoutDoneCount}/{currentWorkout.exercises.length} Done
                </span>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  style={{
                    width: `${Math.round(
                      (workoutDoneCount / currentWorkout.exercises.length) * 100
                    )}%`,
                  }}
                  className="h-full bg-orange-500 rounded-full"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {currentWorkout.exercises.map((ex) => {
                const done = completedIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    onClick={() => toggleExercise(ex.id)}
                    className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 cursor-pointer ${
                      done
                        ? 'bg-green-500/10 border-green-500/40'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center text-xs font-black ${
                        done
                          ? 'bg-green-500 border-green-500 text-black'
                          : 'border-zinc-600'
                      }`}
                    >
                      {done ? '✓' : ''}
                    </span>
                    <div>
                      <p className={`text-sm font-bold ${done ? 'line-through text-green-300' : ''}`}>
                        {ex.name}
                      </p>
                      <p className="text-xs text-zinc-400">{ex.sets}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <nav className="fixed bottom-0 inset-x-0 bg-zinc-900/95 backdrop-blur border-t border-zinc-800">
        <div className="max-w-md mx-auto grid grid-cols-2">
          <button
            onClick={() => setTab('pass')}
            className={`py-3.5 text-xs font-extrabold cursor-pointer ${
              tab === 'pass' ? 'text-orange-400' : 'text-zinc-400'
            }`}
          >
            🎫 My Pass
          </button>
          <button
            onClick={() => setTab('workouts')}
            className={`py-3.5 text-xs font-extrabold cursor-pointer ${
              tab === 'workouts' ? 'text-orange-400' : 'text-zinc-400'
            }`}
          >
            🏋️ Workouts
          </button>
        </div>
      </nav>
    </main>
  );
}