'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../supabase';

const COUNTRIES = [
  { code: '+91', label: '🇮🇳 +91', name: 'India', digits: 10 },
  { code: '+1', label: '🇺🇸 +1', name: 'USA', digits: 10 },
  { code: '+44', label: '🇬🇧 +44', name: 'UK', digits: 10 },
  { code: '+971', label: '🇦🇪 +971', name: 'UAE', digits: 9 },
  { code: '+61', label: '🇦🇺 +61', name: 'Australia', digits: 9 },
];

// Realistic Indian gym hourly rush demo data (5 AM to 10 PM)
const DEMO_HOURLY_COUNTS = [
  { hour: 5, label: '5a', count: 8 },
  { hour: 6, label: '6a', count: 28 },
  { hour: 7, label: '7a', count: 46 },
  { hour: 8, label: '8a', count: 39 },
  { hour: 9, label: '9a', count: 22 },
  { hour: 10, label: '10a', count: 14 },
  { hour: 11, label: '11a', count: 9 },
  { hour: 12, label: '12p', count: 6 },
  { hour: 13, label: '1p', count: 5 },
  { hour: 14, label: '2p', count: 7 },
  { hour: 15, label: '3p', count: 10 },
  { hour: 16, label: '4p', count: 19 },
  { hour: 17, label: '5p', count: 34 },
  { hour: 18, label: '6p', count: 54 },
  { hour: 19, label: '7p', count: 62 },
  { hour: 20, label: '8p', count: 48 },
  { hour: 21, label: '9p', count: 24 },
  { hour: 22, label: '10p', count: 9 },
];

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
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters & Live Clock
  const [searchQuery, setSearchQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');
  const [checkInBanner, setCheckInBanner] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [useDemoAnalytics, setUseDemoAnalytics] = useState(true);
  const [reminderStatusMsg, setReminderStatusMsg] = useState('');

  // Add Member Form State
  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [planName, setPlanName] = useState('Monthly');
  const [totalFee, setTotalFee] = useState(1499);
  const [amountPaid, setAmountPaid] = useState(1499);
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  });
  const [saving, setSaving] = useState(false);

  // Modals
  const [qrMember, setQrMember] = useState(null);
  const [editMember, setEditMember] = useState(null);

  // QR Check-In State
  const [manualCode, setManualCode] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const scannerRef = useRef(null);
  const scanLockRef = useRef(false);

  const selectedCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  function getISTDateString(dateInput = new Date()) {
    return new Date(dateInput).toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kolkata',
    });
  }

  function getISTMonthString(dateInput = new Date()) {
    return getISTDateString(dateInput).slice(0, 7);
  }

  function getISTHour(dateInput) {
    const hrStr = new Date(dateInput).toLocaleString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    });
    return parseInt(hrStr, 10) % 24;
  }

  function formatISTDateTime(dateInput) {
    if (!dateInput) return 'Just now';
    return new Date(dateInput).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  function formatDuration(minutesTotal) {
    const mins = Math.max(0, Math.floor(minutesTotal));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  }

  function getDaysLeft(dateStr) {
    if (!dateStr) return 0;
    const todayStr = getISTDateString();
    const [ty, tm, td] = todayStr.split('-').map(Number);
    const [ey, em, ed] = String(dateStr).slice(0, 10).split('-').map(Number);
    const todayLocal = new Date(ty, tm - 1, td);
    const expLocal = new Date(ey, em - 1, ed);
    return Math.round((expLocal - todayLocal) / (1000 * 60 * 60 * 24));
  }

  async function fetchAllData() {
    setLoading(true);
    const [leadsRes, membersRes, checkInsRes, paymentsRes] = await Promise.all([
      supabase.from('trial_leads').select('*').order('created_at', { ascending: false }),
      supabase.from('members').select('*').order('expiry_date', { ascending: true }),
      supabase.from('check_ins').select('*').order('checked_in_at', { ascending: false }).limit(200),
      supabase.from('payments').select('*').order('paid_at', { ascending: false }).limit(200),
    ]);

    if (!leadsRes.error && leadsRes.data) setLeads(leadsRes.data);
    if (!membersRes.error && membersRes.data) setMembers(membersRes.data);
    if (!checkInsRes.error && checkInsRes.data) {
      setCheckIns(checkInsRes.data);
    } else if (checkInsRes.error) {
      setScannerError('Check-in load error: ' + checkInsRes.error.message);
    }
    if (!paymentsRes.error && paymentsRes.data) setPayments(paymentsRes.data);
    setLoading(false);
  }

  // Live 10-second clock for 2-Hour Gym Floor Timer
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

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
      scanLockRef.current = false;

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
          { fps: 15, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (scanLockRef.current) return;
            scanLockRef.current = true;
            setScannerActive(false);
            verifyAndCheckIn(decodedText);
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          setScannerError(
            'Camera error: ' + (err?.message || 'Permission denied. Use manual ID input.')
          );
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
    setScannerError('');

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
    const scanTimestamp = new Date().toISOString();

    const { data: insertedRows, error: checkInError } = await supabase
      .from('check_ins')
      .insert([
        {
          member_name: member.full_name,
          qr_code_id: member.qr_code_id,
          status: isExpired ? 'EXPIRED' : 'ALLOWED',
          checked_in_at: scanTimestamp,
        },
      ])
      .select();

    if (checkInError) {
      setScannerError('Could not save scan: ' + checkInError.message);
    } else if (insertedRows && insertedRows.length > 0) {
      setCheckIns((prev) => [insertedRows[0], ...prev]);
    } else {
      fetchAllData();
    }

    setCheckingIn(false);
    setManualCode('');
    setScanResult({
      status: isExpired ? 'expired' : 'allowed',
      member,
      daysLeft,
      scannedAt: scanTimestamp,
    });
  }

  async function handleManualMemberCheckIn(member, simulateTwoHoursAgo = false) {
    const daysLeft = getDaysLeft(member.expiry_date);
    const isExpired = daysLeft < 0;
    const scanDate = simulateTwoHoursAgo
      ? new Date(Date.now() - 125 * 60 * 1000)
      : new Date();
    const scanTimestamp = scanDate.toISOString();

    const { data: insertedRows, error } = await supabase
      .from('check_ins')
      .insert([
        {
          member_name: member.full_name,
          qr_code_id: member.qr_code_id,
          status: isExpired ? 'EXPIRED' : 'ALLOWED',
          checked_in_at: scanTimestamp,
        },
      ])
      .select();

    if (error) {
      alert('Check-in error: ' + error.message);
      return;
    }

    if (insertedRows && insertedRows.length > 0) {
      setCheckIns((prev) => [insertedRows[0], ...prev]);
    } else {
      fetchAllData();
    }

    if (!simulateTwoHoursAgo) {
      setCheckInBanner({
        type: isExpired ? 'expired' : 'allowed',
        text: isExpired
          ? `❌ ${member.full_name}'s membership is EXPIRED (${Math.abs(daysLeft)}d ago)!`
          : `✅ ${member.full_name} checked in at ${formatISTDateTime(scanTimestamp)}`,
      });
    }
  }

  async function handleCheckOut(checkInId) {
    const outTime = new Date().toISOString();
    const { error } = await supabase
      .from('check_ins')
      .update({ checked_out_at: outTime })
      .eq('id', checkInId);

    if (!error) {
      setCheckIns((prev) =>
        prev.map((c) => (c.id === checkInId ? { ...c, checked_out_at: outTime } : c))
      );
    }
  }

  async function handleSimulate2HourDemo() {
    const target = members[0] || {
      full_name: 'Demo Member (Rohan)',
      qr_code_id: 'IRON-DEMO01',
      expiry_date: getISTDateString(new Date(Date.now() + 20 * 86400000)),
    };
    const twoHoursFiveMinsAgo = new Date(Date.now() - 125 * 60 * 1000).toISOString();

    const { data: insertedRows, error } = await supabase
      .from('check_ins')
      .insert([
        {
          member_name: target.full_name,
          qr_code_id: target.qr_code_id,
          status: 'ALLOWED',
          checked_in_at: twoHoursFiveMinsAgo,
        },
      ])
      .select();

    if (!error && insertedRows?.[0]) {
      setCheckIns((prev) => [insertedRows[0], ...prev]);
    } else {
      fetchAllData();
    }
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
    setPayments([]);
  }

  function handlePlanChange(selectedPlan) {
    setPlanName(selectedPlan);
    const d = new Date();
    let price = 1499;
    if (selectedPlan === 'Monthly') {
      price = 1499;
      d.setDate(d.getDate() + 30);
    } else if (selectedPlan === 'Quarterly') {
      price = 3999;
      d.setDate(d.getDate() + 90);
    } else {
      price = 11999;
      d.setDate(d.getDate() + 365);
    }
    setTotalFee(price);
    setAmountPaid(price);
    setExpiryDate(getISTDateString(d));
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (phone.length !== selectedCountry.digits) {
      alert(
        `Please enter a valid ${selectedCountry.digits}-digit mobile number for ${selectedCountry.name}.`
      );
      return;
    }

    setSaving(true);
    const qrId = 'IRON-' + Math.floor(100000 + Math.random() * 900000);
    const paidNum = Number(amountPaid) || 0;
    const totalNum = Math.max(paidNum, Number(totalFee) || paidNum);

    const { error } = await supabase.from('members').insert([
      {
        full_name: fullName.trim(),
        phone: `${countryCode} ${phone}`,
        plan_name: planName,
        total_fee: totalNum,
        amount_paid: paidNum,
        expiry_date: expiryDate,
        qr_code_id: qrId,
      },
    ]);

    if (!error && paidNum > 0) {
      await supabase.from('payments').insert([
        {
          member_name: fullName.trim(),
          qr_code_id: qrId,
          amount: paidNum,
          note: `${planName} Join`,
        },
      ]);
    }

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
    const renewAmount = 1499;
    const daysLeft = getDaysLeft(member.expiry_date);
    const baseDate = daysLeft > 0 ? new Date(member.expiry_date) : new Date();
    baseDate.setDate(baseDate.getDate() + 30);
    const newExpiry = getISTDateString(baseDate);

    const newPaid = (Number(member.amount_paid) || 0) + renewAmount;
    const newTotal = (Number(member.total_fee) || Number(member.amount_paid) || 0) + renewAmount;

    const { error } = await supabase
      .from('members')
      .update({
        expiry_date: newExpiry,
        amount_paid: newPaid,
        total_fee: newTotal,
      })
      .eq('id', member.id);

    if (!error) {
      await supabase.from('payments').insert([
        {
          member_name: member.full_name,
          qr_code_id: member.qr_code_id,
          amount: renewAmount,
          note: '+30d Renewal',
        },
      ]);

      if (scanResult?.member?.id === member.id) {
        setScanResult({
          status: 'allowed',
          member: { ...member, expiry_date: newExpiry },
          daysLeft: getDaysLeft(newExpiry),
          scannedAt: scanResult.scannedAt || new Date().toISOString(),
        });
      }
      fetchAllData();
    }
  }

  async function handleCollectDue(member) {
    const due = Math.max(0, (Number(member.total_fee) || 0) - (Number(member.amount_paid) || 0));
    if (due <= 0) return;

    const confirmed = window.confirm(`Collect remaining balance of ₹${due} from ${member.full_name}?`);
    if (!confirmed) return;

    const { error } = await supabase
      .from('members')
      .update({ amount_paid: Number(member.total_fee) })
      .eq('id', member.id);

    if (!error) {
      await supabase.from('payments').insert([
        {
          member_name: member.full_name,
          qr_code_id: member.qr_code_id,
          amount: due,
          note: 'Balance Fee Cleared',
        },
      ]);
      fetchAllData();
    }
  }

  async function handleSaveEditMember(e) {
    e.preventDefault();
    if (!editMember) return;

    const { error } = await supabase
      .from('members')
      .update({
        full_name: editMember.full_name.trim(),
        phone: editMember.phone.trim(),
        plan_name: editMember.plan_name,
        total_fee: Number(editMember.total_fee) || 0,
        amount_paid: Number(editMember.amount_paid) || 0,
        expiry_date: editMember.expiry_date,
      })
      .eq('id', editMember.id);

    if (error) {
      alert('Update error: ' + error.message);
    } else {
      setEditMember(null);
      fetchAllData();
    }
  }

  async function handleDeleteMember(member) {
    const confirmed = window.confirm(
      `Delete ${member.full_name} (${member.qr_code_id})? This cannot be undone.`
    );
    if (!confirmed) return;

    const { error } = await supabase.from('members').delete().eq('id', member.id);
    if (error) {
      alert('Error deleting member: ' + error.message);
    } else {
      fetchAllData();
    }
  }

  function handleConvertLead(lead) {
    const digits = (lead.phone || '').replace(/\D/g, '').slice(-10);
    setFullName(lead.name || '');
    setCountryCode('+91');
    setPhone(digits);
    setActiveTab('members');
  }

  async function handleRunAutoReminders(dueList) {
    if (dueList.length === 0) return;
    const nowIso = new Date().toISOString();
    const ids = dueList.map((m) => m.id);

    const { error } = await supabase
      .from('members')
      .update({ last_reminded_at: nowIso })
      .in('id', ids);

    if (error) {
      setReminderStatusMsg('Error running reminders: ' + error.message);
    } else {
      setReminderStatusMsg(
        `✅ Auto-alert queued for ${dueList.length} member(s)! They will see an automatic renewal banner inside their IRONCORE mobile app.`
      );
      fetchAllData();
    }
  }

  function formatWhatsApp(phoneNum, message) {
    const digits = phoneNum.replace(/\D/g, '');
    const fullNumber = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
  }

  if (!authChecked) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center">
        Checking access...
      </main>
    );
  }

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

  // Computed Metrics
  const currentMonth = getISTMonthString();
  const monthlyRevenue =
    payments.length > 0
      ? payments
          .filter((p) => getISTMonthString(p.paid_at) === currentMonth)
          .reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : members.reduce((sum, m) => sum + (Number(m.amount_paid) || 0), 0);

  const totalDueBalance = members.reduce((sum, m) => {
    const due = Math.max(0, (Number(m.total_fee) || Number(m.amount_paid) || 0) - (Number(m.amount_paid) || 0));
    return sum + due;
  }, 0);

  const expiringThreeDaysList = members.filter((m) => {
    const d = getDaysLeft(m.expiry_date);
    return d >= 0 && d <= 3;
  });
  const expiredList = members.filter((m) => getDaysLeft(m.expiry_date) < 0);
  const autoReminderQueue = [...expiringThreeDaysList, ...expiredList];

  const todayIST = getISTDateString();
  const todayCheckIns = checkIns.filter(
    (c) => c.checked_in_at && getISTDateString(c.checked_in_at) === todayIST
  );

  // Active Floor Members (checked in within last 12h, ALLOWED, and not checked out)
  const twelveHoursAgoMs = nowMs - 12 * 60 * 60 * 1000;
  const activeOnFloor = checkIns
    .filter(
      (c) =>
        c.status === 'ALLOWED' &&
        !c.checked_out_at &&
        c.checked_in_at &&
        new Date(c.checked_in_at).getTime() >= twelveHoursAgoMs
    )
    .map((c) => {
      const minsInside = (nowMs - new Date(c.checked_in_at).getTime()) / 60000;
      return { ...c, minsInside };
    });

  const overTwoHoursCount = activeOnFloor.filter((c) => c.minsInside >= 120).length;

  // Hourly Crowd Analytics Data (5 AM to 10 PM)
  const liveHourlyCounts = DEMO_HOURLY_COUNTS.map((slot) => {
    const count = checkIns.filter(
      (c) => c.status === 'ALLOWED' && c.checked_in_at && getISTHour(c.checked_in_at) === slot.hour
    ).length;
    return { ...slot, count };
  });

  const chartData = useDemoAnalytics ? DEMO_HOURLY_COUNTS : liveHourlyCounts;
  const maxHourlyCount = Math.max(1, ...chartData.map((d) => d.count));
  const peakSlot = chartData.reduce(
    (best, cur) => (cur.count > best.count ? cur : best),
    chartData[0]
  );

  const filteredMembers = members.filter((m) => {
    const daysLeft = getDaysLeft(m.expiry_date);
    const due = Math.max(0, (Number(m.total_fee) || Number(m.amount_paid) || 0) - (Number(m.amount_paid) || 0));

    if (memberFilter === 'expiring' && !(daysLeft >= 0 && daysLeft <= 3)) return false;
    if (memberFilter === 'expired' && !(daysLeft < 0)) return false;
    if (memberFilter === 'due' && due <= 0) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.full_name?.toLowerCase().includes(q) ||
      m.phone?.toLowerCase().includes(q) ||
      m.qr_code_id?.toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-zinc-950 text-white p-5 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-black text-orange-500 tracking-wide">
              IRONCORE <span className="text-white">GYM OS</span>
            </h1>
            <p className="text-zinc-400 text-xs mt-1">Owner Console • {session.user.email}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={fetchAllData}
              className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              ↻ Refresh
            </button>
            <Link
              href="/"
              className="border border-zinc-700 hover:border-zinc-500 px-4 py-2 rounded-xl text-xs font-semibold"
            >
              Public Website
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-500/15 hover:bg-red-500/30 text-red-400 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        {/* 5 KPI CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
          <div className={`rounded-2xl p-5 border ${overTwoHoursCount > 0 ? 'bg-red-500/10 border-red-500/60' : 'bg-zinc-900 border-orange-500/40'}`}>
            <p className="text-zinc-400 text-[11px] font-bold uppercase">On Gym Floor Now</p>
            <p className="text-3xl font-black text-white mt-1">{activeOnFloor.length}</p>
            <p className={`text-xs mt-1 font-bold ${overTwoHoursCount > 0 ? 'text-red-400 animate-pulse' : 'text-zinc-400'}`}>
              {overTwoHoursCount > 0
                ? `⏰ ${overTwoHoursCount} over 2 hrs!`
                : `${todayCheckIns.length} scans today`}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-[11px] font-bold uppercase">Active Members</p>
            <p className="text-3xl font-black text-white mt-1">
              {members.length - expiredList.length}
            </p>
            <p className="text-zinc-500 text-xs mt-1">{members.length} total registered</p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-[11px] font-bold uppercase">This Month Revenue</p>
            <p className="text-3xl font-black text-green-400 mt-1">
              ₹{monthlyRevenue.toLocaleString('en-IN')}
            </p>
            <p className="text-zinc-500 text-xs mt-1">
              {totalDueBalance > 0 ? `₹${totalDueBalance.toLocaleString('en-IN')} fee due` : 'All fees cleared'}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-[11px] font-bold uppercase">3-Day Expiry Queue</p>
            <p className="text-3xl font-black text-yellow-400 mt-1">{autoReminderQueue.length}</p>
            <p className="text-zinc-500 text-xs mt-1">
              {expiringThreeDaysList.length} ending • {expiredList.length} expired
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <p className="text-zinc-400 text-[11px] font-bold uppercase">Website Trial Leads</p>
            <p className="text-3xl font-black text-orange-400 mt-1">{leads.length}</p>
            <p className="text-zinc-500 text-xs mt-1">From public #trial form</p>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex flex-wrap gap-2.5 mt-7">
          <button
            onClick={() => setActiveTab('checkin')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition ${
              activeTab === 'checkin'
                ? 'bg-orange-500 text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            📷 Floor &amp; QR Check-In {overTwoHoursCount > 0 ? `(${overTwoHoursCount} ⏰)` : ''}
          </button>

          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('analytics');
            }}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition ${
              activeTab === 'analytics'
                ? 'bg-orange-500 text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            📊 Rush-Hour Analytics
          </button>

          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('reminders');
            }}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition ${
              activeTab === 'reminders'
                ? 'bg-orange-500 text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            🤖 Auto-Reminders ({autoReminderQueue.length})
          </button>

          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('members');
            }}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition ${
              activeTab === 'members'
                ? 'bg-orange-500 text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            👥 Members &amp; Billing ({members.length})
          </button>

          <button
            onClick={() => {
              setScannerActive(false);
              setActiveTab('leads');
            }}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm cursor-pointer transition ${
              activeTab === 'leads'
                ? 'bg-orange-500 text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            🎯 Trial Leads ({leads.length})
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: QR CHECK-IN + LIVE 2-HOUR FLOOR MONITOR */}
        {/* ============================================================ */}
        {activeTab === 'checkin' && (
          <div className="mt-6 grid lg:grid-cols-2 gap-6">
            {/* LEFT: QR SCANNER + RESULT */}
            <div className="space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                <h2 className="text-lg font-bold text-orange-400">Front Desk QR Check-In</h2>
                <p className="text-zinc-400 text-xs mt-1">
                  Scan member&apos;s phone QR pass or enter their IRON-XXXXXX code.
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
                      className="w-full bg-orange-500 hover:bg-orange-600 text-black font-extrabold py-3.5 rounded-xl text-sm cursor-pointer transition"
                    >
                      📷 Start Camera QR Scanner
                    </button>
                  )}

                  {scannerError && (
                    <p className="text-red-400 text-xs mt-3 bg-red-500/10 border border-red-500/30 p-3 rounded-xl">
                      {scannerError}
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    verifyAndCheckIn(manualCode);
                  }}
                  className="mt-5 pt-5 border-t border-zinc-800 flex gap-2"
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

                {scanResult && (
                  <div
                    className={`mt-5 rounded-2xl p-5 border ${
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
                          {scanResult.member.plan_name} •{' '}
                          {scanResult.daysLeft === 0
                            ? 'Expires today'
                            : `${scanResult.daysLeft} days left`}
                        </p>
                        <p className="text-zinc-400 text-xs mt-2 font-mono">
                          🕒 Entry logged at: {formatISTDateTime(scanResult.scannedAt)} (2h timer started)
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
                        <button
                          onClick={() => handleRenew30Days(scanResult.member)}
                          className="mt-3 bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
                        >
                          +30d Renew Now (₹1,499)
                        </button>
                      </div>
                    )}

                    {scanResult.status === 'not_found' && (
                      <p className="text-red-400 font-bold text-sm">
                        ❓ No member found with ID: <span className="font-mono">{scanResult.code}</span>
                      </p>
                    )}

                    {scanResult.status === 'error' && (
                      <p className="text-red-400 text-sm">Error: {scanResult.message}</p>
                    )}

                    <button
                      onClick={() => {
                        setScanResult(null);
                        setScannerActive(true);
                      }}
                      className="mt-4 text-xs underline text-zinc-300 cursor-pointer block"
                    >
                      Scan Next Member
                    </button>
                  </div>
                )}
              </div>

              {/* RECENT LOG */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                  <span className="font-bold text-sm">Recent Scan History</span>
                  <span className="text-xs text-orange-400 font-bold">
                    {todayCheckIns.length} today
                  </span>
                </div>
                {checkIns.length === 0 ? (
                  <p className="p-5 text-zinc-400 text-xs">No scans recorded yet.</p>
                ) : (
                  <div className="divide-y divide-zinc-800 max-h-64 overflow-y-auto">
                    {checkIns.slice(0, 20).map((c) => (
                      <div key={c.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-sm">{c.member_name}</p>
                          <p className="text-zinc-400 font-mono">
                            In: {formatISTDateTime(c.checked_in_at)}
                            {c.checked_out_at ? ` • Out: ${formatISTDateTime(c.checked_out_at)}` : ''}
                          </p>
                        </div>
                        <span
                          className={`font-bold px-2.5 py-1 rounded-full ${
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

            {/* RIGHT: LIVE 2-HOUR GYM FLOOR MONITOR (NO WHATSAPP) */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden h-fit">
              <div className="p-5 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">⏱️ Live Gym Floor (2-Hour Limit)</h2>
                  <p className="text-zinc-400 text-xs">
                    Automatically flags members who stay 2+ hours (alert also shows in their app!)
                  </p>
                </div>
                <button
                  onClick={handleSimulate2HourDemo}
                  className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-orange-300 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
                >
                  🧪 Simulate 2h Alert
                </button>
              </div>

              {activeOnFloor.length === 0 ? (
                <div className="p-8 text-center text-zinc-400 text-sm">
                  <p>No members currently checked in on the floor.</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Scan a QR pass, click ✓ Check In, or tap &ldquo;Simulate 2h Alert&rdquo; for a pitch demo.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {activeOnFloor.map((c) => {
                    const isOver2h = c.minsInside >= 120;
                    const isWarning = c.minsInside >= 105 && c.minsInside < 120;

                    return (
                      <div
                        key={c.id}
                        className={`p-5 flex flex-wrap items-center justify-between gap-3 ${
                          isOver2h ? 'bg-red-500/10' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-base">{c.member_name}</h3>
                            <span
                              className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                                isOver2h
                                  ? 'bg-red-500 text-white animate-pulse'
                                  : isWarning
                                  ? 'bg-yellow-500/20 text-yellow-300'
                                  : 'bg-green-500/20 text-green-400'
                              }`}
                            >
                              {isOver2h
                                ? `⏰ ${formatDuration(c.minsInside)} — OVER 2 HRS!`
                                : isWarning
                                ? `⚠️ ${formatDuration(c.minsInside)} inside`
                                : `${formatDuration(c.minsInside)} inside`}
                            </span>
                          </div>
                          <p className="text-zinc-400 text-xs mt-1 font-mono">
                            Entered: {formatISTDateTime(c.checked_in_at)} • {c.qr_code_id}
                          </p>
                          {isOver2h && (
                            <p className="text-red-300 text-xs mt-1 font-semibold">
                              🔔 Leave reminder triggered on member&apos;s app &amp; front desk!
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => handleCheckOut(c.id)}
                          className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                        >
                          Check Out ✓
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: RUSH-HOUR CROWD ANALYTICS */}
        {/* ============================================================ */}
        {activeTab === 'analytics' && (
          <div className="mt-6 space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white">Peak Gym Rush Hours (5 AM – 10 PM)</h2>
                  <p className="text-zinc-400 text-xs mt-1">
                    Helps gym owners schedule trainers, AC load, and crowd slots.
                  </p>
                </div>
                <div className="flex bg-zinc-950 border border-zinc-800 rounded-xl p-1">
                  <button
                    onClick={() => setUseDemoAnalytics(true)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      useDemoAnalytics ? 'bg-orange-500 text-black' : 'text-zinc-400'
                    }`}
                  >
                    Pitch Demo Graph
                  </button>
                  <button
                    onClick={() => setUseDemoAnalytics(false)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      !useDemoAnalytics ? 'bg-orange-500 text-black' : 'text-zinc-400'
                    }`}
                  >
                    Live DB Data
                  </button>
                </div>
              </div>

              {/* BAR CHART */}
              <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-5">
                <div className="h-56 flex items-end gap-1.5 sm:gap-2.5 pt-6">
                  {chartData.map((slot) => {
                    const heightPct = Math.max(4, Math.round((slot.count / maxHourlyCount) * 100));
                    const isPeak = slot.hour === peakSlot.hour && slot.count > 0;
                    const isBusy = slot.count >= maxHourlyCount * 0.65;

                    return (
                      <div key={slot.hour} className="flex-1 flex flex-col items-center h-full justify-end group">
                        <span className="text-[10px] text-zinc-400 mb-1 opacity-80 group-hover:opacity-100 font-mono">
                          {slot.count}
                        </span>
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-t-lg transition-all ${
                            isPeak
                              ? 'bg-orange-500 shadow-lg shadow-orange-500/30'
                              : isBusy
                              ? 'bg-orange-400/75'
                              : 'bg-zinc-700 hover:bg-zinc-600'
                          }`}
                        />
                        <span className="text-[10px] text-zinc-500 mt-2 font-mono">{slot.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* INSIGHTS ROW */}
              <div className="grid md:grid-cols-3 gap-4 mt-6">
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                  <p className="text-zinc-400 text-xs">🔥 Busiest Hour</p>
                  <p className="text-xl font-extrabold text-orange-400 mt-1">
                    {peakSlot.hour > 12 ? `${peakSlot.hour - 12}:00 PM` : `${peakSlot.hour}:00 AM`} ({peakSlot.count} members)
                  </p>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                  <p className="text-zinc-400 text-xs">☀️ Quietest Afternoon Window</p>
                  <p className="text-xl font-extrabold text-green-400 mt-1">12:00 PM – 3:00 PM</p>
                  <p className="text-zinc-500 text-xs mt-1">Great slot for discount off-peak plans!</p>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                  <p className="text-zinc-400 text-xs">💳 Payments Recorded</p>
                  <p className="text-xl font-extrabold text-white mt-1">{payments.length} transactions</p>
                  <p className="text-zinc-500 text-xs mt-1">
                    ₹{monthlyRevenue.toLocaleString('en-IN')} collected this month
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: 3-DAY EXPIRY AUTO-REMINDERS */}
        {/* ============================================================ */}
        {activeTab === 'reminders' && (
          <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
              <div>
                <h2 className="text-xl font-bold text-orange-400">
                  🤖 Automated Expiry Alerts (3 Days &amp; Expired)
                </h2>
                <p className="text-zinc-400 text-xs mt-1">
                  Automatically detects expiring members and pushes renewal alerts directly to their IRONCORE app.
                </p>
              </div>
              <button
                onClick={() => handleRunAutoReminders(autoReminderQueue)}
                disabled={autoReminderQueue.length === 0}
                className="bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-black font-extrabold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                ⚡ Send In-App Auto Alerts ({autoReminderQueue.length})
              </button>
            </div>

            {reminderStatusMsg && (
              <div className="mt-4 bg-green-500/15 border border-green-500/40 text-green-300 text-xs font-bold p-3.5 rounded-xl">
                {reminderStatusMsg}
              </div>
            )}

            {autoReminderQueue.length === 0 ? (
              <p className="py-10 text-center text-zinc-400 text-sm">
                🎉 Zero members expiring in the next 3 days!
              </p>
            ) : (
              <div className="divide-y divide-zinc-800 mt-4">
                {autoReminderQueue.map((m) => {
                  const daysLeft = getDaysLeft(m.expiry_date);
                  const isExpired = daysLeft < 0;

                  return (
                    <div key={m.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base">{m.full_name}</h3>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                              isExpired ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-300'
                            }`}
                          >
                            {isExpired
                              ? `Expired ${Math.abs(daysLeft)}d ago`
                              : daysLeft === 0
                              ? 'Expires Today!'
                              : `Ending in ${daysLeft} days`}
                          </span>
                        </div>
                        <p className="text-zinc-400 text-xs mt-1">
                          Auto-message: &ldquo;Your {m.plan_name} membership is{' '}
                          {isExpired ? 'expired' : `ending in ${daysLeft} days`} ({m.expiry_date}).&rdquo;
                        </p>
                        {m.last_reminded_at && (
                          <p className="text-green-400 text-[11px] mt-1">
                            ✓ Last app alert sent: {formatISTDateTime(m.last_reminded_at)}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRenew30Days(m)}
                          className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                        >
                          +30d Renew
                        </button>
                        <a
                          href={formatWhatsApp(
                            m.phone,
                            `Hi ${m.full_name}! Your IRONCORE Gym (${m.plan_name}) membership is ending on ${m.expiry_date}. Renew today!`
                          )}
                          target="_blank"
                          className="bg-green-500 hover:bg-green-600 text-black text-xs font-bold px-3 py-2 rounded-lg"
                        >
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: MEMBERS & BILLING */}
        {/* ============================================================ */}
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
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs text-zinc-400">Phone / WhatsApp</label>
                    <span className="text-[11px] text-zinc-500">
                      {phone.length}/{selectedCountry.digits}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        const newCode = e.target.value;
                        setCountryCode(newCode);
                        const nextC =
                          COUNTRIES.find((c) => c.code === newCode) || COUNTRIES[0];
                        setPhone((prev) => prev.slice(0, nextC.digits));
                      }}
                      className="bg-zinc-950 border border-zinc-700 rounded-xl px-2 py-2.5 text-xs shrink-0"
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
                      onChange={(e) =>
                        setPhone(
                          e.target.value
                            .replace(/\D/g, '')
                            .slice(0, selectedCountry.digits)
                        )
                      }
                      maxLength={selectedCountry.digits}
                      placeholder={`${selectedCountry.digits}-digit mobile`}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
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
                    <label className="block text-xs text-zinc-400 mb-1">Total Fee (₹)</label>
                    <input
                      type="number"
                      required
                      value={totalFee}
                      onChange={(e) => setTotalFee(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Paid Now (₹)</label>
                    <input
                      type="number"
                      required
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                {Number(totalFee) > Number(amountPaid) && (
                  <p className="text-yellow-400 text-xs font-bold">
                    Pending Balance Due: ₹{Number(totalFee) - Number(amountPaid)}
                  </p>
                )}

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

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-black font-extrabold py-3 rounded-xl text-sm cursor-pointer transition"
                >
                  {saving ? 'Saving...' : 'Add Member & Generate QR'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-bold">Member Directory ({filteredMembers.length})</span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, phone, or IRON-..."
                    className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs w-full sm:w-64"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'all', label: 'All' },
                    { key: 'expiring', label: 'Ending ≤3d' },
                    { key: 'expired', label: 'Expired' },
                    { key: 'due', label: 'Fee Due ₹' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setMemberFilter(f.key)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        memberFilter === f.key
                          ? 'bg-orange-500 text-black'
                          : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {checkInBanner && (
                <div
                  className={`mx-5 mt-4 p-3 rounded-xl border flex items-center justify-between text-xs font-bold ${
                    checkInBanner.type === 'allowed'
                      ? 'bg-green-500/15 border-green-500/40 text-green-300'
                      : 'bg-red-500/15 border-red-500/40 text-red-300'
                  }`}
                >
                  <span>{checkInBanner.text}</span>
                  <button
                    onClick={() => setCheckInBanner(null)}
                    className="ml-3 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {loading ? (
                <p className="p-6 text-zinc-400">Loading...</p>
              ) : filteredMembers.length === 0 ? (
                <p className="p-6 text-zinc-400">No members match this filter.</p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {filteredMembers.map((m) => {
                    const daysLeft = getDaysLeft(m.expiry_date);
                    const isExpired = daysLeft < 0;
                    const isExpiringSoon = daysLeft >= 0 && daysLeft <= 3;
                    const due = Math.max(
                      0,
                      (Number(m.total_fee) || Number(m.amount_paid) || 0) -
                        (Number(m.amount_paid) || 0)
                    );

                    return (
                      <div key={m.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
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
                                : daysLeft === 0
                                ? 'Expires Today'
                                : `${daysLeft}d left`}
                            </span>
                            {due > 0 && (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                                ₹{due} Due
                              </span>
                            )}
                          </div>
                          <p className="text-zinc-400 text-xs mt-1">
                            📞 {m.phone} • {m.plan_name} (Paid ₹{m.amount_paid}) • Exp: {m.expiry_date} • {m.qr_code_id}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleManualMemberCheckIn(m)}
                            className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            ✓ Check In
                          </button>
                          {due > 0 && (
                            <button
                              onClick={() => handleCollectDue(m)}
                              className="bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                            >
                              Collect ₹{due}
                            </button>
                          )}
                          <button
                            onClick={() => setQrMember(m)}
                            className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            QR
                          </button>
                          <button
                            onClick={() => setEditMember({ ...m })}
                            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleRenew30Days(m)}
                            className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            +30d
                          </button>
                          <button
                            onClick={() => handleDeleteMember(m)}
                            className="bg-red-500/15 hover:bg-red-500/30 text-red-400 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: TRIAL LEADS */}
        {/* ============================================================ */}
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
                        📞 {lead.phone} • 🎯 {lead.goal} • 📅 {formatISTDateTime(lead.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleConvertLead(lead)}
                        className="bg-orange-500 hover:bg-orange-600 text-black font-bold px-4 py-2 rounded-xl text-xs cursor-pointer"
                      >
                        Convert to Member →
                      </button>
                      <a
                        href={formatWhatsApp(
                          lead.phone,
                          `Hi ${lead.name}! Thanks for booking a 1-Day Free Trial at IRONCORE Gym for ${lead.goal}. What time would you like to visit today?`
                        )}
                        target="_blank"
                        className="bg-green-500 hover:bg-green-600 text-black font-bold px-4 py-2 rounded-xl text-xs"
                      >
                        WhatsApp
                      </a>
                    </div>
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

      {/* EDIT MEMBER MODAL */}
      {editMember && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveEditMember}
            className="bg-zinc-900 border border-zinc-700 rounded-3xl p-6 max-w-md w-full space-y-4"
          >
            <h3 className="text-xl font-bold text-orange-400">Edit Member</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editMember.full_name}
                onChange={(e) => setEditMember({ ...editMember, full_name: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Phone</label>
              <input
                type="text"
                required
                value={editMember.phone}
                onChange={(e) => setEditMember({ ...editMember, phone: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Total Fee (₹)</label>
                <input
                  type="number"
                  value={editMember.total_fee ?? editMember.amount_paid ?? 0}
                  onChange={(e) => setEditMember({ ...editMember, total_fee: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Amount Paid (₹)</label>
                <input
                  type="number"
                  value={editMember.amount_paid ?? 0}
                  onChange={(e) => setEditMember({ ...editMember, amount_paid: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Expiry Date</label>
              <input
                type="date"
                required
                value={editMember.expiry_date}
                onChange={(e) => setEditMember({ ...editMember, expiry_date: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditMember(null)}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 py-3 rounded-xl font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-black py-3 rounded-xl font-bold text-sm cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
