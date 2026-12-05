'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabase';

export default function AdminDashboard() {
  // Auth State
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // CRM Data State
  const [activeTab, setActiveTab] = useState('checkin');
  const [leads, setLeads] = useState([]);
  const [members, setMembers] = useState([]);
  const [checkIns, setCheckIns] = useState([]);
  const [loading, setLoading] = useState(false);

  // Add Member Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [planName, setPlanName] = useState('Monthly');
  const [amountPaid, setAmountPaid] = useState(1499);
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [saving, setSaving] = useState(false);
  const [qrMember, setQrMember] = useState(null);

  // QR Check-In State
  const [manualCode, setManualCode] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const scannerRef = useRef(null);

  async function fetchAllData() {
    setLoading(true);
    const [leadsRes, membersRes, checkInsRes] = await Promise.all([
      supabase.from('trial_leads').select('*').order('created_at', { ascending: false }),
      supabase.from('members').select('*').order('expiry_date', { ascending: true }),
      supabase.from('check_ins').select('*').order('checked_in_at', { ascending: false }).limit(25),
    ]);

    if (!leadsRes.error && leadsRes.data) setLeads(leadsRes.data);
    if (!membersRes.error && membersRes.data) setMembers(membersRes.data);
    if (!checkInsRes.error && checkInsRes.data) setCheckIns(checkInsRes.data);
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthChecked(true);
      if (session) fetchAllData();
    });
  }, []);

  // Camera Scanner Lifecycle
  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      if (!scannerActive || activeTab !== 'checkin') return;
      setScannerError('');

      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;

        const html5QrCode = new Html5Qrcode('qr-reader');
        scannerRef.current = html5QrCode;

        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          setScannerError('No camera found. You can type the IRON-XXXXXX ID manually below.');
          setScannerActive(false);
          return;
        }

        const cameraId = cameras[cameras.length - 1].id;

        await html5QrCode.start(
          cameraId,
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            setScannerActive(false);
            verifyAndCheckIn(decodedText);
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          setScannerError('Camera error: ' + (err?.message || 'Permission denied. Use manual ID input.'));
          setScannerActive(false);
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        try {
          if (instance.isScanning) {
            instance.stop().then(() => instance.clear()).catch(() => {});
          } else {
            instance.clear();
          }
        } catch {}
      }
    };
  }, [scannerActive, activeTab]);

  async function verifyAndCheckIn(rawCode) {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) return;

    setCheckingIn(true);
    setScanResult(null);

    const { data: member, error } = await supabase
      .from('members')
      .select('*')
      .ilike('qr_code_id', cleanCode)
      .maybeSingle();

    if (error) {
      setCheckingIn(false);
      setScanResult({ status: 'error', message: error.message });
      return;
    }

    if (!member) {
      setCheckingIn(false);
      setScanResult({ status: 'not_found', code: cleanCode });
      return;
    }

    const daysLeft = getDaysLeft(member.expiry_date);
    const isExpired = daysLeft < 0;

    await supabase.from('check_ins').insert([
      {
        member_name: member.full_name,
        qr_code_id: member.qr_code_id,
        status: isExpired ? 'EXPIRED' : 'ALLOWED',
      },
    ]);

    setCheckingIn(false);
    setManualCode('');
    setScanResult({
      status: isExpired ? 'expired' : 'allowed',
      member,
      daysLeft,
    });
    fetchAllData();
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
    } else {
      setSession(data.session);
      fetchAllData();
    }
  }

  async function handleLogout() {
    setScannerActive(false);
    await supabase.auth.signOut();
    setSession(null);
    setLeads([]);
    setMembers([]);
    setCheckIns([]);
  }

  function handlePlanChange(selectedPlan) {
    setPlanName(selectedPlan);
    const d = new Date();
    if (selectedPlan === 'Monthly') {
      setAmountPaid(1499);
      d.setDate(d.getDate() + 30);
    } else if (selectedPlan === 'Quarterly') {
      setAmountPaid(3999);
      d.setDate(d.getDate() + 90);
    } else {
      setAmountPaid(11999);
      d.setDate(d.getDate() + 365);
    }
    setExpiryDate(d.toISOString().split('T')[0]);
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setSaving(true);
    const qrId = 'IRON-' + Math.floor(100000 + Math.random() * 900000);

    const { error } = await supabase.from('members').insert([
      {
        full_name: fullName,
        phone,
        plan_name: planName,
        amount_paid: Number(amountPaid),
        expiry_date: expiryDate,
        qr_code_id: qrId,
      },
    ]);

    setSaving(false);
    if (error) {
      alert('Error adding member: ' + error.message);
    } else {
      setFullName('');
      setPhone('');
      fetchAllData();
    }
  }

  async function handleRenew30Days(member) {
    const baseDate = new Date(member.expiry_date) > new Date() ? new Date(member.expiry_date) : new Date();
    baseDate.setDate(baseDate.getDate() + 30);
    const newExpiry = baseDate.toISOString().split('T')[0];

    const { error } = await supabase
      .from('members')
      .update({ expiry_date: newExpiry })
      .eq('id', member.id);

    if (!error) {
      if (scanResult?.member?.id === member.id) {
        setScanResult({
          status: 'allowed',
          member: { ...member, expiry_date: newExpiry },
          daysLeft: getDaysLeft(newExpiry),
        });
      }
      fetchAllData();
    }
  }

  function getDaysLeft(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(dateStr);
    return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  }

  function formatWhatsApp(phoneNum, message) {
    const digits = phoneNum.replace(/\D/g, '');
    const fullNumber = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
  }

  // Loading Screen
  if (!authChecked) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center">
        Checking access...
      </main>
    );
  }

  // Login Screen
  if (!session) {
    return (
      <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-6 font-sans">
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 max-w-md w-full">
          <h1 className="text-2xl font-extrabold text-orange-500 text-center">
            IRONCORE <span className="text-white">STAFF LOGIN</span>
          </h1>
          <p className="text-zinc-400 text-sm text-center mt-2">
            Sign in with your gym owner credentials
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Owner Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@ironcore.com"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-sm"
              />
            </div>

            {authError && <p className="text-red-400 text-xs text-center">{authError}</p>}

            <button
              type="submit"
              className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-3 rounded-xl text-sm cursor-pointer transition"
            >
              Unlock Admin CRM
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-zinc-400 hover:text-white text-xs">
              ← Back to Gym Website
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const totalRevenue = members.reduce((sum, m) => sum + (m.amount_paid || 0), 0);
  const expiringCount = members.filter((m) => getDaysLeft(m.expiry_date) <= 5).length;

  return (
    <main className="min-h-screen bg-zinc-950 text-white p-6 md:p-10 font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-orange-500">
              IRONCORE <span className="text-white">GYM CRM</span>
            </h1>
            <p className="text-zinc-400 text-sm mt-1">Logged in as {session.user.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={fetchAllData}
              className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
            >
              Refresh
            </button>
            <Link
              href="/"
              className="border border-zinc-700 hover:border-zinc-500 px-4 py-2 rounded-lg text-sm"
            >
              Website
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-xs uppercase">Total Members</p>
            <p className="text-3xl font-extrabold text-white mt-1">{members.length}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-xs uppercase">Total Revenue</p>
            <p className="text-3xl font-extrabold text-green-400 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-xs uppercase">Expiring / Expired</p>
            <p className="text-3xl font-extrabold text-red-400 mt-1">{expiringCount}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-xs uppercase">Trial Leads</p>
            <p className="text-3xl font-extrabold text-orange-400 mt-1">{leads.length}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mt-8">
          <button
            onClick={() => setActiveTab('checkin')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
              activeTab === 'checkin' ? 'bg-orange-500 text-black' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            QR Check-In
          </button>
          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('members');
            }}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
              activeTab === 'members' ? 'bg-orange-500 text-black' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            Paying Members ({members.length})
          </button>
          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('leads');
            }}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition ${
              activeTab === 'leads' ? 'bg-orange-500 text-black' : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
            }`}
          >
            Free Trial Leads ({leads.length})
          </button>
        </div>

        {/* TAB 0: QR CHECK-IN SCANNER */}
        {activeTab === 'checkin' && (
          <div className="mt-6 grid lg:grid-cols-2 gap-8">
            {/* Left: Scanner & Manual Entry */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-orange-400">Front Desk QR Check-In</h2>
              <p className="text-zinc-400 text-xs mt-1">
                Scan the member&apos;s phone QR pass or enter their IRON-XXXXXX code.
              </p>

              <div className="mt-5">
                {scannerActive ? (
                  <div>
                    <div id="qr-reader" className="w-full rounded-2xl overflow-hidden bg-black" />
                    <button
                      onClick={() => setScannerActive(false)}
                      className="mt-3 w-full bg-zinc-800 hover:bg-zinc-700 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Stop Camera
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setScanResult(null);
                      setScannerActive(true);
                    }}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-3.5 rounded-xl text-sm cursor-pointer transition"
                  >
                    📷 Start Camera QR Scanner
                  </button>
                )}

                {scannerError && <p className="text-red-400 text-xs mt-3">{scannerError}</p>}
              </div>

              {/* Manual Code Fallback */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyAndCheckIn(manualCode);
                }}
                className="mt-6 pt-5 border-t border-zinc-800 flex gap-2"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Or type ID (e.g. IRON-123456)"
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm uppercase"
                />
                <button
                  type="submit"
                  disabled={checkingIn}
                  className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  {checkingIn ? 'Checking...' : 'Verify'}
                </button>
              </form>

              {/* Result Card */}
              {scanResult && (
                <div
                  className={`mt-6 rounded-2xl p-5 border ${
                    scanResult.status === 'allowed'
                      ? 'bg-green-500/10 border-green-500/40'
                      : 'bg-red-500/10 border-red-500/40'
                  }`}
                >
                  {scanResult.status === 'allowed' && (
                    <div>
                      <p className="text-green-400 font-extrabold text-lg">✅ CHECK-IN ALLOWED</p>
                      <h3 className="text-2xl font-bold mt-1">{scanResult.member.full_name}</h3>
                      <p className="text-zinc-300 text-sm mt-1">
                        {scanResult.member.plan_name} • {scanResult.daysLeft} days left (Expires {scanResult.member.expiry_date})
                      </p>
                    </div>
                  )}

                  {scanResult.status === 'expired' && (
                    <div>
                      <p className="text-red-400 font-extrabold text-lg">❌ MEMBERSHIP EXPIRED</p>
                      <h3 className="text-2xl font-bold mt-1">{scanResult.member.full_name}</h3>
                      <p className="text-zinc-300 text-sm mt-1">
                        Expired on {scanResult.member.expiry_date} ({Math.abs(scanResult.daysLeft)} days ago)
                      </p>
                      <div className="flex flex-wrap gap-2 mt-4">
                        <button
                          onClick={() => handleRenew30Days(scanResult.member)}
                          className="bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
                        >
                          +30d Renew Now
                        </button>
                        <a
                          href={formatWhatsApp(
                            scanResult.member.phone,
                            `Hi ${scanResult.member.full_name}! Your IRONCORE Gym membership expired on ${scanResult.member.expiry_date}. Renew today to continue your workouts!`
                          )}
                          target="_blank"
                          className="bg-green-500 hover:bg-green-600 text-black font-bold text-xs px-4 py-2 rounded-lg"
                        >
                          WhatsApp Renewal
                        </a>
                      </div>
                    </div>
                  )}

                  {scanResult.status === 'not_found' && (
                    <div>
                      <p className="text-red-400 font-extrabold text-lg">❓ INVALID QR PASS</p>
                      <p className="text-zinc-300 text-sm mt-1">
                        No member found with ID: <span className="font-mono">{scanResult.code}</span>
                      </p>
                    </div>
                  )}

                  {scanResult.status === 'error' && (
                    <p className="text-red-400 text-sm">Error: {scanResult.message}</p>
                  )}

                  <button
                    onClick={() => {
                      setScanResult(null);
                      setScannerActive(true);
                    }}
                    className="mt-4 text-xs underline text-zinc-300 cursor-pointer"
                  >
                    Scan Next Member
                  </button>
                </div>
              )}
            </div>

            {/* Right: Recent Check-Ins Log */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden h-fit">
              <div className="p-5 border-b border-zinc-800 font-bold">
                Recent Check-Ins ({checkIns.length})
              </div>
              {checkIns.length === 0 ? (
                <p className="p-6 text-zinc-400 text-sm">No check-ins recorded yet.</p>
              ) : (
                <div className="divide-y divide-zinc-800 max-h-[460px] overflow-y-auto">
                  {checkIns.map((c) => (
                    <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm">{c.member_name}</p>
                        <p className="text-zinc-400 text-xs font-mono">
                          {c.qr_code_id} • {new Date(c.checked_in_at).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          c.status === 'ALLOWED'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: PAYING MEMBERS */}
        {activeTab === 'members' && (
          <div className="mt-6 grid lg:grid-cols-3 gap-8">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-fit">
              <h2 className="text-lg font-bold mb-4 text-orange-400">+ Add Paying Member</h2>
              <form onSubmit={handleAddMember} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Member Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rohan Patil"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Plan</label>
                  <select
                    value={planName}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                  >
                    <option value="Monthly">Monthly (30 Days)</option>
                    <option value="Quarterly">Quarterly (90 Days)</option>
                    <option value="Annual">Annual (365 Days)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Fee Paid (₹)</label>
                    <input
                      type="number"
                      required
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Expiry Date</label>
                    <input
                      type="date"
                      required
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-black font-bold py-3 rounded-xl text-sm cursor-pointer transition"
                >
                  {saving ? 'Saving...' : 'Add Member & Generate QR'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-zinc-800 font-bold">Member Directory (Sorted by Expiry)</div>
              {loading ? (
                <p className="p-6 text-zinc-400">Loading...</p>
              ) : members.length === 0 ? (
                <p className="p-6 text-zinc-400">No members yet. Add your first member on the left!</p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {members.map((m) => {
                    const daysLeft = getDaysLeft(m.expiry_date);
                    const isExpired = daysLeft < 0;
                    const isExpiringSoon = daysLeft >= 0 && daysLeft <= 5;

                    return (
                      <div key={m.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base">{m.full_name}</h3>
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                isExpired
                                  ? 'bg-red-500/20 text-red-400'
                                  : isExpiringSoon
                                  ? 'bg-yellow-500/20 text-yellow-400'
                                  : 'bg-green-500/20 text-green-400'
                              }`}
                            >
                              {isExpired
                                ? 'EXPIRED'
                                : isExpiringSoon
                                ? `Expiring in ${daysLeft}d`
                                : `Active (${daysLeft}d left)`}
                            </span>
                          </div>
                          <p className="text-zinc-400 text-xs mt-1">
                            📞 {m.phone} • {m.plan_name} (₹{m.amount_paid}) • Expires: {m.expiry_date} • ID: {m.qr_code_id}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => setQrMember(m)}
                            className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            QR Pass
                          </button>
                          <button
                            onClick={() => handleRenew30Days(m)}
                            className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            +30d Renew
                          </button>
                          <a
                            href={formatWhatsApp(
                              m.phone,
                              `Hi ${m.full_name}! Your IRONCORE Gym (${m.plan_name}) membership expires on ${m.expiry_date}. Pay via UPI to renew and keep your fitness streak going!`
                            )}
                            target="_blank"
                            className="bg-green-500 hover:bg-green-600 text-black text-xs font-bold px-3 py-2 rounded-lg"
                          >
                            WhatsApp Alert
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: FREE TRIAL LEADS */}
        {activeTab === 'leads' && (
          <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-zinc-800 font-bold">Recent Free Trial Enquiries</div>
            {leads.length === 0 ? (
              <p className="p-6 text-zinc-400">No trial leads yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {leads.map((lead) => (
                  <div key={lead.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-lg">{lead.name}</h3>
                      <p className="text-zinc-400 text-sm">
                        📞 {lead.phone} • 🎯 {lead.goal} • 📅 {new Date(lead.created_at).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <a
                      href={formatWhatsApp(
                        lead.phone,
                        `Hi ${lead.name}! Thanks for booking a 1-Day Free Trial at IRONCORE Gym for ${lead.goal}. What time would you like to visit today?`
                      )}
                      target="_blank"
                      className="bg-green-500 hover:bg-green-600 text-black font-bold px-4 py-2 rounded-xl text-sm"
                    >
                      WhatsApp Follow-Up
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* QR PASS MODAL */}
      {qrMember && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl p-8 max-w-sm w-full text-center">
            <p className="text-orange-500 font-extrabold text-sm tracking-widest">IRONCORE DIGITAL PASS</p>
            <h3 className="text-2xl font-bold mt-2">{qrMember.full_name}</h3>
            <p className="text-zinc-400 text-sm mb-6">{qrMember.plan_name} • Expires {qrMember.expiry_date}</p>

            <div className="bg-white p-4 rounded-2xl inline-block">
              <QRCodeSVG value={qrMember.qr_code_id} size={180} />
            </div>

            <p className="text-zinc-400 text-xs mt-4 font-mono">{qrMember.qr_code_id}</p>
            <button
              onClick={() => setQrMember(null)}
              className="mt-6 w-full bg-zinc-800 hover:bg-zinc-700 py-3 rounded-xl font-bold text-sm cursor-pointer"
            >
              Close Pass
            </button>
          </div>
        </div>
      )}
    </main>
  );
}