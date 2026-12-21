import { useMemo, useRef, useState } from 'react';
import { Plus, Edit3, Trash2, Upload, Search, Sparkles, AlertTriangle } from 'lucide-react';
import { createActivity, updateActivity, deleteActivity } from '../../services/activityService';
import { uploadImageWithProgress } from '../../services/storageService';
import { DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import { useToast } from '../../context/ToastContext';
import Modal from '../common/Modal';

const EMPTY = { name: '', destinationId: '', description: '', duration: '', imageUrl: '', cost: 0, status: 'active' };

export default function AdminActivities({ activities, destinations, destMap, tableMissing }) {
  const { addToast } = useToast();
  const fileRef = useRef(null);
  const editFileRef = useRef(null);

  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState('All');

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      const matchQ = !q || (a.name || '').toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q);
      const matchD = destFilter === 'All' || a.destinationId === destFilter;
      return matchQ && matchD;
    });
  }, [activities, search, destFilter]);

  const handleImagePick = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return addToast('Please choose an image file.', 'error');
    if (file.size > 2 * 1024 * 1024) return addToast('Image must be under 2 MB.', 'error');
    try {
      const url = await uploadImageWithProgress(file, 'activities');
      setter((p) => ({ ...p, imageUrl: url }));
      addToast('Activity image loaded.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createActivity(form);
      addToast('Activity added!', 'success');
      setForm(EMPTY);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (a) => {
    setEditing(a);
    setEditForm({
      name: a.name || '',
      destinationId: a.destinationId || '',
      description: a.description || '',
      duration: a.duration || '',
      imageUrl: a.imageUrl || '',
      cost: a.cost || 0,
      status: a.status || 'active'
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setUpdating(true);
    try {
      await updateActivity(editing.id, editForm);
      addToast('Activity updated!', 'success');
      setEditing(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (a) => {
    if (!window.confirm(`Delete activity "${a.name}"?`)) return;
    try {
      await deleteActivity(a.id);
      addToast('Activity removed.', 'info');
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
            <strong>Database Setup Required:</strong> Run <code>supabase/admin_dashboard_migration.sql</code> in your Supabase SQL Editor to create the <code>public.activities</code> table with Admin-only RLS.
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} className="card" style={{ padding: 24 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Sparkles size={19} color="var(--ad-forest-600)" /> Add New Activity
        </h3>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Activity Name</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mandovi Sunset Cruise" /></div>
          <div className="form-group">
            <label className="form-label">Destination</label>
            <select className="form-control" required value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              <option value="">-- Select Destination --</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Activity Duration</label><input className="form-control" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="e.g. 2 Hours" /></div>
          <div className="form-group"><label className="form-label">Activity Cost (₹, 0 if included)</label><input type="number" min={0} className="form-control" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></div>
        </div>
        <div className="form-group">
          <label className="form-label">Activity Image (URL or Upload)</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="form-control" style={{ flex: '1 1 240px' }} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline btn-sm"><Upload size={14} /> Upload Image</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleImagePick(e, setForm)} />
          </div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <button type="submit" disabled={saving || tableMissing} className="btn btn-primary"><Plus size={15} /> {saving ? 'Adding...' : 'Add Activity'}</button>
      </form>

      <div className="ad-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="form-control" style={{ paddingLeft: 36 }} placeholder="Search activities..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 'auto', minWidth: 180 }} value={destFilter} onChange={(e) => setDestFilter(e.target.value)}>
          <option value="All">All Destinations</option>
          {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <span className="badge badge-sage">{filtered.length} activities</span>
      </div>

      {filtered.length === 0 ? (
        <div className="ad-empty">
          <Sparkles size={24} />
          <strong>No Activities Added Yet</strong>
          <span style={{ fontSize: '0.86rem' }}>Create destination experiences above to enrich your packages.</span>
        </div>
      ) : (
        <div className="grid-3">
          {filtered.map((a) => (
            <div key={a.id} className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <img
                src={a.imageUrl || DEFAULT_TRAVEL_FALLBACK}
                alt={a.name}
                onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                style={{ width: '100%', height: 165, objectFit: 'cover' }}
              />
              <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ad-forest-600)', textTransform: 'uppercase' }}>
                  {destMap[a.destinationId] || 'General'}
                </span>
                <h3 style={{ fontSize: '1.1rem' }}>{a.name}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--ad-text-secondary)', flex: 1 }}>{a.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #f0e8da', fontSize: '0.84rem' }}>
                  <span>{a.duration || 'Flexible'} · <strong>{a.cost > 0 ? `₹${a.cost.toLocaleString('en-IN')}` : 'Included'}</strong></span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" onClick={() => openEdit(a)} className="btn btn-ghost btn-sm" style={{ padding: '5px 8px' }}><Edit3 size={13} /></button>
                    <button type="button" onClick={() => handleDelete(a)} className="btn btn-danger btn-sm" style={{ padding: '5px 8px' }}><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit Activity — ${editing?.name || ''}`}>
        {editing && (
          <form onSubmit={handleUpdate}>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Activity Name</label><input className="form-control" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Destination</label>
                <select className="form-control" required value={editForm.destinationId} onChange={(e) => setEditForm({ ...editForm, destinationId: e.target.value })}>
                  {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Duration</label><input className="form-control" value={editForm.duration} onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Cost (₹)</label><input type="number" min={0} className="form-control" value={editForm.cost} onChange={(e) => setEditForm({ ...editForm, cost: e.target.value })} /></div>
            </div>
            <div className="form-group">
              <label className="form-label">Image URL / Upload</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="form-control" value={editForm.imageUrl} onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })} />
                <button type="button" onClick={() => editFileRef.current?.click()} className="btn btn-outline btn-sm"><Upload size={14} /></button>
                <input ref={editFileRef} type="file" accept="image/*" hidden onChange={(e) => handleImagePick(e, setEditForm)} />
              </div>
            </div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={3} required value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
            <button type="submit" disabled={updating} className="btn btn-primary" style={{ width: '100%' }}>{updating ? 'Saving...' : 'Save Changes'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
