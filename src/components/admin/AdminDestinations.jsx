import { useMemo, useRef, useState } from 'react';
import { Plus, Edit3, Trash2, Search, Upload, MapPin } from 'lucide-react';
import { TRIP_CATEGORIES } from '../../constants/tripOptions';
import { createDestination, updateDestination, deleteDestination } from '../../services/destinationService';
import { uploadImageWithProgress } from '../../services/storageService';
import { getDestinationImage, DEFAULT_TRAVEL_FALLBACK } from '../../constants/travelImages';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';

const EMPTY_FORM = {
  name: '',
  location: '',
  country: 'India',
  category: 'Nature',
  bestTime: '',
  startingPrice: '',
  imageUrl: '',
  description: '',
  status: 'published'
};

export default function AdminDestinations({ destinations, trips }) {
  const { addToast } = useToast();
  const fileRef = useRef(null);
  const editFileRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      const matchQ = !q || (d.name || '').toLowerCase().includes(q) || (d.location || '').toLowerCase().includes(q);
      const matchC = catFilter === 'All' || d.category === catFilter;
      return matchQ && matchC;
    });
  }, [destinations, search, catFilter]);

  const handleImagePick = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return addToast('Please choose an image file.', 'error');
    if (file.size > 2.5 * 1024 * 1024) return addToast('Image must be under 2.5 MB.', 'error');
    try {
      const dataUrl = await uploadImageWithProgress(file, 'destinations');
      setter((prev) => ({ ...prev, imageUrl: dataUrl }));
      addToast('Image ready to save!', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createDestination({
        ...form,
        images: form.imageUrl ? [form.imageUrl.trim()] : []
      });
      addToast('Destination added! It is now synced with Explore Destinations.', 'success');
      setForm(EMPTY_FORM);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (d) => {
    setEditing(d);
    setEditForm({
      name: d.name || '',
      location: d.location || '',
      country: d.country || 'India',
      category: d.category || 'Nature',
      bestTime: d.bestTime || '',
      startingPrice: d.startingPrice ?? '',
      imageUrl: d.images?.[0] || '',
      description: d.description || '',
      status: d.status || 'published'
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setUpdating(true);
    try {
      await updateDestination(editing.id, {
        name: editForm.name.trim(),
        location: editForm.location.trim(),
        country: editForm.country.trim() || 'India',
        category: editForm.category,
        bestTime: editForm.bestTime.trim(),
        startingPrice: editForm.startingPrice,
        description: editForm.description.trim(),
        status: editForm.status,
        images: editForm.imageUrl ? [editForm.imageUrl.trim()] : []
      });
      addToast('Destination updated!', 'success');
      setEditing(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (d) => {
    if (!window.confirm(`Delete destination "${d.name}"? This cannot be undone.`)) return;
    try {
      await deleteDestination(d.id);
      addToast(`Deleted ${d.name}.`, 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleStatus = async (d) => {
    try {
      const next = d.status === 'published' ? 'draft' : 'published';
      await updateDestination(d.id, { status: next });
      addToast(`${d.name} marked as ${next}.`, 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <form onSubmit={handleCreate} className="card" style={{ padding: 24 }}>
        <h3 style={{ marginBottom: 14 }}>Add New Destination</h3>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Destination Name</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Munnar" /></div>
          <div className="form-group"><label className="form-label">Location</label><input className="form-control" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Idukki, Kerala" /></div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {TRIP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Best Time to Visit</label><input className="form-control" value={form.bestTime} onChange={(e) => setForm({ ...form, bestTime: e.target.value })} placeholder="October – March" /></div>
          <div className="form-group"><label className="form-label">Starting Price (₹)</label><input type="number" min={0} className="form-control" value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} placeholder="e.g. 5999" /></div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="published">Published (Visible to Customers)</option>
              <option value="draft">Draft (Hidden)</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Destination Image (Paste URL or Upload)</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input className="form-control" style={{ flex: '1 1 260px' }} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://images.unsplash.com/..." />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline btn-sm">
              <Upload size={15} /> Upload Image
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleImagePick(e, setForm)} />
          </div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Highlight beaches, hills, culture, and group experience..." /></div>
        <button type="submit" disabled={saving} className="btn btn-primary"><Plus size={16} /> {saving ? 'Adding...' : 'Add Destination'}</button>
      </form>

      {/* Search & Category Filter */}
      <div className="ad-filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} color="var(--ad-text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="form-control" style={{ paddingLeft: 36 }} placeholder="Search destinations..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 'auto', minWidth: 180 }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {Array.from(new Set(destinations.map((d) => d.category).filter(Boolean))).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="badge badge-sage">{filtered.length} destinations</span>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Destination</th>
              <th>Location</th>
              <th>Category</th>
              <th>Best Time</th>
              <th>Starting Price</th>
              <th>Packages</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--ad-text-muted)' }}>No destinations match your filter.</td></tr>
            ) : (
              filtered.map((d) => {
                const pkgTrips = trips.filter((t) => t.destinationId === d.id);
                const minTripPrice = pkgTrips.length > 0 ? Math.min(...pkgTrips.map((t) => Number(t.basePrice || 0))) : null;
                const priceShown = d.startingPrice ?? minTripPrice;
                return (
                  <tr key={d.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={getDestinationImage(d.name, d.images)}
                          alt={d.name}
                          onError={(e) => { e.currentTarget.src = DEFAULT_TRAVEL_FALLBACK; }}
                          style={{ width: 46, height: 34, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                        />
                        <strong>{d.name}</strong>
                      </div>
                    </td>
                    <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={13} color="var(--ad-forest-600)" /> {d.location}</span></td>
                    <td>{d.category}</td>
                    <td>{d.bestTime || '—'}</td>
                    <td>{priceShown != null ? `₹${Number(priceShown).toLocaleString('en-IN')}` : '—'}</td>
                    <td>{pkgTrips.length}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => openEdit(d)} className="btn btn-ghost btn-sm" title="Edit"><Edit3 size={13} /></button>
                        <button type="button" onClick={() => toggleStatus(d)} className="btn btn-outline btn-sm">
                          {d.status === 'published' ? 'Hide' : 'Publish'}
                        </button>
                        <button type="button" onClick={() => handleDelete(d)} className="btn btn-danger btn-sm" title="Delete"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Destination Modal */}
      <Modal isOpen={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit Destination — ${editing?.name || ''}`}>
        {editing && (
          <form onSubmit={handleUpdate}>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Name</label><input className="form-control" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Location</label><input className="form-control" required value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-control" value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
                  {TRIP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Best Time to Visit</label><input className="form-control" value={editForm.bestTime} onChange={(e) => setEditForm({ ...editForm, bestTime: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Starting Price (₹)</label><input type="number" min={0} className="form-control" value={editForm.startingPrice} onChange={(e) => setEditForm({ ...editForm, startingPrice: e.target.value })} /></div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Image URL / Upload</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input className="form-control" style={{ flex: '1 1 200px' }} value={editForm.imageUrl} onChange={(e) => setEditForm({ ...editForm, imageUrl: e.target.value })} />
                <button type="button" onClick={() => editFileRef.current?.click()} className="btn btn-outline btn-sm"><Upload size={14} /> Upload</button>
                <input ref={editFileRef} type="file" accept="image/*" hidden onChange={(e) => handleImagePick(e, setEditForm)} />
              </div>
            </div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={3} required value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
            <button type="submit" disabled={updating} className="btn btn-primary" style={{ width: '100%' }}>
              {updating ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
