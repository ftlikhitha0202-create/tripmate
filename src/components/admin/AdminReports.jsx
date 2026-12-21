import { useMemo, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { AdminBarChart, AdminDonutChart, AdminMonthlyColumnChart } from './AdminCharts';

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminReports({ bookings, payments, customers, destMap }) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const inRange = (iso) => {
    if (!fromDate && !toDate) return true;
    if (!iso) return false;
    const key = new Date(iso).toISOString().slice(0, 10);
    if (fromDate && key < fromDate) return false;
    if (toDate && key > toDate) return false;
    return true;
  };

  const filteredBookings = useMemo(() => bookings.filter((b) => inRange(b.createdAt)), [bookings, fromDate, toDate]);
  const filteredPayments = useMemo(() => payments.filter((p) => inRange(p.paymentDate)), [payments, fromDate, toDate]);
  const filteredCustomers = useMemo(() => customers.filter((c) => inRange(c.createdAt)), [customers, fromDate, toDate]);

  const approvedCount = filteredBookings.filter((b) => ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed', 'Confirmed', 'Completed'].includes(b.status)).length;
  const rejectedCount = filteredBookings.filter((b) => b.status === 'Rejected').length;
  const confirmedCount = filteredBookings.filter((b) => b.status === 'Confirmed').length;
  const verifiedPayments = filteredPayments.filter((p) => p.status === 'Verified');
  const verifiedRevenue = verifiedPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const destBookingsChart = useMemo(() => {
    const map = {};
    filteredBookings.forEach((b) => {
      const k = destMap[b.destinationId] || 'Other';
      map[k] = (map[k] || 0) + 1;
    });
    return Object.entries(map).map(([label, value]) => ({ label, value, color: '#2b5a3d' })).sort((a, b) => b.value - a.value);
  }, [filteredBookings, destMap]);

  const monthlyBookings = useMemo(() => {
    const buckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleString('en-IN', { month: 'short' }), value: 0 });
    }
    const map = Object.fromEntries(buckets.map((b) => [b.key, b]));
    filteredBookings.forEach((b) => {
      const dt = new Date(b.createdAt);
      if (Number.isNaN(dt.getTime())) return;
      const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (map[k]) map[k].value += 1;
    });
    return buckets;
  }, [filteredBookings]);

  const monthlyRevenue = useMemo(() => {
    const buckets = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleString('en-IN', { month: 'short' }), value: 0 });
    }
    const map = Object.fromEntries(buckets.map((b) => [b.key, b]));
    verifiedPayments.forEach((p) => {
      const dt = new Date(p.verifiedAt || p.paymentDate);
      if (Number.isNaN(dt.getTime())) return;
      const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      if (map[k]) map[k].value += Number(p.amount || 0);
    });
    return buckets;
  }, [verifiedPayments]);

  const statusDonut = [
    { label: 'Pending', value: filteredBookings.filter((b) => b.status === 'Pending').length, color: '#d49a1a' },
    { label: 'Approved / Awaiting', value: filteredBookings.filter((b) => ['Accepted', 'Approved', 'Awaiting Payment', 'Payment Completed'].includes(b.status)).length, color: '#1d5c6e' },
    { label: 'Confirmed', value: confirmedCount, color: '#1b5e35' },
    { label: 'Rejected', value: rejectedCount, color: '#9b2c2c' },
    { label: 'Cancelled', value: filteredBookings.filter((b) => b.status === 'Cancelled').length, color: '#7d8a80' }
  ];

  const applyPreset = (days) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setFromDate(start.toISOString().slice(0, 10));
    setToDate(end.toISOString().slice(0, 10));
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* Date Filters & Exports */}
      <div className="ad-filter-bar" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: 4 }}>From Date</label>
            <input type="date" className="form-control" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: 4 }}>To Date</label>
            <input type="date" className="form-control" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => applyPreset(30)} className="ad-chip">Last 30 Days</button>
            <button type="button" onClick={() => applyPreset(90)} className="ad-chip">Last 90 Days</button>
            <button type="button" onClick={() => { setFromDate(''); setToDate(''); }} className="btn btn-ghost btn-sm"><RotateCcw size={14} /> All Time</button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', paddingTop: 12, borderTop: '1px solid #f0e8da' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => downloadCsv(
              'tripmate-bookings-report.csv',
              ['Booking Code', 'Customer', 'Email', 'Destination', 'Package', 'Start Date', 'Transport', 'Travellers', 'Amount', 'Status', 'Created At'],
              filteredBookings.map((b) => [b.bookingCode, b.customerName, b.customerEmail, destMap[b.destinationId] || '', b.tripTitle, b.startDate, b.transportType, b.numTravellers, b.finalAmount, b.status, b.createdAt])
            )}
          >
            <Download size={14} /> Export Bookings CSV
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => downloadCsv(
              'tripmate-payments-report.csv',
              ['Reference', 'Booking Code', 'Customer', 'Trip', 'Amount', 'Status', 'Payment Date', 'Verified At'],
              filteredPayments.map((p) => [p.transactionRef, p.bookingCode, p.customerName, p.tripTitle, p.amount, p.status, p.paymentDate, p.verifiedAt || ''])
            )}
          >
            <Download size={14} /> Export Payments CSV
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => downloadCsv(
              'tripmate-customers-report.csv',
              ['Name', 'Email', 'Phone', 'Interests', 'Registered At'],
              filteredCustomers.map((c) => [c.name, c.email, c.phone || '', c.interests || '', c.createdAt || ''])
            )}
          >
            <Download size={14} /> Export Customers CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="ad-stats-grid">
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Total Bookings</div><div className="ad-stat-value">{filteredBookings.length}</div></div></div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Approved &amp; Confirmed</div><div className="ad-stat-value">{approvedCount}</div></div></div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Rejected Bookings</div><div className="ad-stat-value">{rejectedCount}</div></div></div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Customer Registrations</div><div className="ad-stat-value">{filteredCustomers.length}</div></div></div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Verified Payments</div><div className="ad-stat-value">{verifiedPayments.length}</div></div></div>
        <div className="ad-stat-card" style={{ cursor: 'default' }}><div><div className="ad-stat-label">Verified Revenue</div><div className="ad-stat-value">₹{verifiedRevenue.toLocaleString('en-IN')}</div></div></div>
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 18 }}>
        <AdminMonthlyColumnChart title="Monthly Bookings" subtitle="Requests submitted per month" months={monthlyBookings} />
        <AdminMonthlyColumnChart title="Monthly Verified Revenue" subtitle="Admin-verified payments only" months={monthlyRevenue} valuePrefix="₹" />
        <AdminBarChart title="Destination-Wise Bookings" subtitle="Bookings grouped by destination" items={destBookingsChart} />
        <AdminDonutChart title="Approved vs Rejected Breakdown" subtitle="Status distribution in selected range" items={statusDonut} />
      </div>
    </div>
  );
}
