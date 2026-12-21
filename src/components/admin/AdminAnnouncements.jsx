import { useState } from 'react';
import { Megaphone, Plus, Edit3, Trash2, Send, AlertTriangle } from 'lucide-react';
import { createAnnouncement, updateAnnouncement, deleteAnnouncement } from '../../services/announcementService';
import { sendNotification } from '../../services/notificationService';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const CATEGORIES = ['Travel Update', 'Important Notice', 'Schedule Change', 'Safety Alert', 'Offer'];
const EMPTY = { title: '', message: '', category: 'Travel Update', tripId: '', destinationId: '', published: true, notifyCustomers: true };

export default function AdminAnnouncements({ currentUser, announcements, trips, destinations, customers, bookings, destMap, tableMissing }) {
  const { addToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY);
  const [updating, setUpdating] = useState(false);

  const broadcast = async ({ title, message, tripId, category }) => {
    const targets = tripId
      ? Array.from(new Set(bookings.filter((b) => b.tripId === tripId && b.status === 'Confirmed').map((b) => b.customerId).filter(Boolean)))
      : customers.map((c) => c.uid).filter(Boolean);

    if (targets.length === 0) return 0;
    await Promise.all(
      targets.map((uid) =>
        sendNotification(uid, {
          title: `Announcement (${category}): ${title}`,
          message,
          type: category === 'Safety Alert' ? 'warning' : 'info'
        })
      )
    );
    return targets.length;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let savedInTable = false;
      if (!tableMissing) {
        await createAnnouncement(form, currentUser?.uid);
        savedInTable = true;
      }
      let sent = 0;
      if (form.published && form.notifyCustomers) {
        sent = await broadcast(form);
      }
      if (savedInTable) {
        addToast(`Announcement published${sent ? ` & sent to ${sent} customer(s)` : ''}!`, 'success');
      } else {
        addToast(`Notification broadcast to ${sent} customer(s). Run supabase/admin_dashboard_migration.sql to also save announcements history.`, 'info');
      }
      setForm(EMPTY);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setUpdating(true);
    try {
      await updateAnnouncement(editing.id, editForm);
      addToast('Announcement updated!', 'success');
      setEditing(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleTogglePublish = async (a) => {
    try {
      await updateAnnouncement(a.id, { published: !a.published });
      addToast(a.published ? 'Announcement unpublished.' : 'Announcement published!', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = async (a) => {
    if (!window.confirm(`Delete announcement "${a.title}"?`)) return;
    try {
      await deleteAnnouncement(a.id);
      addToast('Announcement deleted.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {tableMissing && (
        <div className="ad-notice">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database Setup Note:</strong> Run <code>supabase/admin_dashboard_migration.sql</code> in Supabase SQL Editor to enable full announcement history/editing. Until then, publishing still broadcasts directly to customer notifications.
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} className="card" style={{ padding: 24 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Megaphone size={19} color="var(--ad-forest-600)" /> Create &amp; Publish Announcement
        </h3>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Announcement Title</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Reporting Time Updated for Goa Trip" /></div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Target Trip Package (Optional)</label>
            <select className="form-control" value={form.tripId} onChange={(e) => setForm({ ...form, tripId: e.target.value })}>
              <option value="">All Registered Customers</option>
              {trips.map((t) => <option key={t.id} value={t.id}>{t.title} (Confirmed Travellers)</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Related Destination (Optional)</label>
            <select className="form-control" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              <option value="">None</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group"><label className="form-label">Announcement Message</label><textarea className="form-control" rows={3} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Write clear travel updates, reminders, or notices..." /></div>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 16, fontSize: '0.88rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Publish Immediately
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <input type="checkbox" checked={form.notifyCustomers} onChange={(e) => setForm({ ...form, notifyCustomers: e.target.checked })} /> Also push to Customer Notifications
          </label>
        </div>
        <button type="submit" disabled={saving} className="btn btn-primary">
          {form.published ? <Send size={15} /> : <Plus size={15} />}
          {saving ? 'Publishing...' : form.published ? 'Publish Announcement' : 'Save Draft'}
        </button>
      </form>

      {/* Saved Announcements */}
      <div style={{ display: 'grid', gap: 14 }}>
        <h3 style={{ fontSize: '1.16rem' }}>Published &amp; Draft Announcements ({announcements.length})</h3>
        {announcements.length === 0 ? (
          <div className="ad-empty">
            <Megaphone size={24} />
            <span>No announcements saved yet.</span>
          </div>
        ) : (
          announcements.map((a) => (
            <div key={a.id} className="card" style={{ padding: 20, display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', marginBottom: 5 }}>
                    <span className="badge badge-sage">{a.category}</span>
                    <StatusBadge status={a.published ? 'Published' : 'Hidden'} />
                    {a.destinationId && <span className="badge badge-info">{destMap[a.destinationId] || 'Destination'}</span>}
                  </div>
                  <h4 style={{ fontSize: '1.08rem' }}>{a.title}</h4>
                </div>
                <small style={{ color: 'var(--ad-text-muted)' }}>{new Date(a.createdAt).toLocaleString('en-IN')}</small>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--ad-text-secondary)', lineHeight: 1.6 }}>{a.message}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <button type="button" onClick={() => { setEditing(a); setEditForm({ title: a.title, message: a.message, category: a.category, tripId: a.tripId || '', destinationId: a.destinationId || '', published: a.published }); }} className="btn btn-ghost btn-sm"><Edit3 size={13} /> Edit</button>
                <button type="button" onClick={() => handleTogglePublish(a)} className="btn btn-outline btn-sm">{a.published ? 'Unpublish' : 'Publish'}</button>
                <button type="button" onClick={() => handleDelete(a)} className="btn btn-danger btn-sm"><Trash2 size={13} /> Delete</button>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Announcement">
        {editing && (
          <form onSubmit={handleUpdate}>
            <div className="form-group"><label className="form-label">Title</label><input className="form-control" required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-control" value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Message</label><textarea className="form-control" rows={3} required value={editForm.message} onChange={(e) => setEditForm({ ...editForm, message: e.target.value })} /></div>
            <button type="submit" disabled={updating} className="btn btn-primary" style={{ width: '100%' }}>{updating ? 'Saving...' : 'Save Changes'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
