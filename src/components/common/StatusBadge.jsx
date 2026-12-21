export default function StatusBadge({ status }) {
  const s = (status || '').toLowerCase();
  let cls = 'badge-sage';
  if (['confirmed', 'published', 'verified', 'completed', 'booking open', 'approved', 'resolved'].includes(s)) {
    cls = 'badge-success';
  } else if (['pending', 'awaiting payment', 'approved (awaiting payment)', 'pending verification', 'upcoming', 'demo paid (pending verification)', 'paused', 'open'].includes(s)) {
    cls = 'badge-warning';
  } else if (['rejected', 'cancelled', 'fully booked', 'hidden', 'failed'].includes(s)) {
    cls = 'badge-danger';
  } else if (['accepted', 'payment completed', 'ongoing', 'in progress'].includes(s)) {
    cls = 'badge-info';
  }
  return <span className={`badge ${cls}`}>{status}</span>;
}
