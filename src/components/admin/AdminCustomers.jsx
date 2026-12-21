import { useMemo, useState } from 'react';
import { Search, Eye, Users } from 'lucide-react';
import CustomerAvatar from '../customer/CustomerAvatar';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const PAGE_SIZE = 10;

export default function AdminCustomers({ customers, bookings, destMap }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const selectedBookings = selected ? bookings.filter((b) => b.customerId === selected.uid) : [];

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="ad-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            className="form-control"
            style={{ paddingLeft: 36 }}
            placeholder="Search customer name, email, or phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <span className="badge badge-sage"><Users size={12} /> {filtered.length} customers</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Registered On</th>
              <th>Bookings</th>
              <th>Account Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--ad-text-muted)' }}>No customers found.</td></tr>
            ) : (
              paged.map((c) => {
                const count = bookings.filter((b) => b.customerId === c.uid).length;
                return (
                  <tr key={c.uid}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CustomerAvatar src={c.photoUrl} name={c.name || c.email} size={34} border="1px solid var(--ad-beige-border)" />
                        <strong>{c.name || 'Customer'}</strong>
                      </div>
                    </td>
                    <td>{c.email}</td>
                    <td>{c.phone || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    <td><span className="badge badge-sage">{count}</span></td>
                    <td><StatusBadge status={c.accountStatus === 'Suspended' ? 'Rejected' : 'Confirmed'} /></td>
                    <td>
                      <button type="button" onClick={() => setSelected(c)} className="btn btn-outline btn-sm">
                        <Eye size={13} /> Profile
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="ad-pagination">
          <span>Page {currentPage} of {totalPages}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <button type="button" className="btn btn-outline btn-sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      )}

      {/* Customer Profile & Booking History Modal (NEVER exposes passwords) */}
      <Modal isOpen={Boolean(selected)} onClose={() => setSelected(null)} title={`Customer Profile — ${selected?.name || ''}`}>
        {selected && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <CustomerAvatar src={selected.photoUrl} name={selected.name || selected.email} size={58} border="2px solid var(--ad-beige-200)" />
              <div>
                <h3 style={{ fontSize: '1.2rem' }}>{selected.name || 'Customer'}</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--ad-text-secondary)' }}>{selected.email}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)' }}>
                  Phone: {selected.phone || '—'} · Joined: {selected.createdAt ? new Date(selected.createdAt).toLocaleDateString('en-IN') : '—'}
                </div>
              </div>
            </div>

            {selected.interests && (
              <div className="ad-info-box" style={{ fontSize: '0.86rem' }}>
                <strong>Travel Interests:</strong> {selected.interests}
              </div>
            )}

            <div>
              <h4 style={{ marginBottom: 8 }}>Booking History ({selectedBookings.length})</h4>
              {selectedBookings.length === 0 ? (
                <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.88rem' }}>No bookings submitted yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Booking</th><th>Destination</th><th>Package</th><th>Amount</th><th>Status</th></tr></thead>
                    <tbody>
                      {selectedBookings.map((b) => (
                        <tr key={b.id}>
                          <td><strong>{b.bookingCode}</strong></td>
                          <td>{destMap[b.destinationId] || '—'}</td>
                          <td>{b.tripTitle}</td>
                          <td>₹{Number(b.finalAmount || 0).toLocaleString('en-IN')}</td>
                          <td><StatusBadge status={b.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
