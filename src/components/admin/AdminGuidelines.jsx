import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { getSafetyInfo, saveSafetyInfo } from '../../services/tripService';
import { useToast } from '../../context/ToastContext';

const EMPTY = {
  emergencyContact: '',
  organizerContact: '',
  driverContact: '',
  hotelContact: '',
  pickupDropInfo: '',
  guidelines: '',
  requiredDocuments: '',
  packingRecommendations: '',
  groupRules: '',
  cancellationPolicy: ''
};

export default function AdminGuidelines({ trips, destMap }) {
  const { addToast } = useToast();
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id || '');
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedTripId) return;
    getSafetyInfo(selectedTripId).then((saf) => setForm(saf || EMPTY));
  }, [selectedTripId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedTripId) return;
    setSaving(true);
    try {
      const res = await saveSafetyInfo(selectedTripId, form);
      if (res?.extendedSaved === false) {
        addToast('Core safety info saved! Run supabase/admin_dashboard_migration.sql to also persist documents, packing, group rules & cancellation policy.', 'info');
      } else {
        addToast('Travel guidelines & safety policies saved!', 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ padding: 24, maxWidth: 860 }}>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <ShieldAlert size={19} color="var(--ad-forest-600)" /> Travel Guidelines &amp; Safety Policies
      </h3>
      <p style={{ fontSize: '0.86rem', color: 'var(--ad-text-muted)', marginBottom: 18 }}>
        Configure safety contacts, required documents, packing tips, group rules, and cancellation policies per package.
      </p>

      <div className="form-group" style={{ maxWidth: 420 }}>
        <label className="form-label">Select Trip Package</label>
        <select className="form-control" value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
          <option value="">-- Choose Trip Package --</option>
          {trips.map((t) => <option key={t.id} value={t.id}>{t.title} ({destMap[t.destinationId] || 'Trip'})</option>)}
        </select>
      </div>

      {selectedTripId && (
        <form onSubmit={handleSave} style={{ display: 'grid', gap: 4 }}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Emergency Contact / Helpline</label><input className="form-control" required value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="112 / Tourist Police" /></div>
            <div className="form-group"><label className="form-label">Organizer Contact</label><input className="form-control" value={form.organizerContact} onChange={(e) => setForm({ ...form, organizerContact: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Driver Contact</label><input className="form-control" value={form.driverContact} onChange={(e) => setForm({ ...form, driverContact: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Hotel Contact</label><input className="form-control" value={form.hotelContact} onChange={(e) => setForm({ ...form, hotelContact: e.target.value })} /></div>
          </div>
          <div className="form-group"><label className="form-label">Pickup &amp; Drop Info</label><input className="form-control" value={form.pickupDropInfo} onChange={(e) => setForm({ ...form, pickupDropInfo: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">General Travel Guidelines &amp; Safety Instructions</label><textarea className="form-control" rows={3} value={form.guidelines} onChange={(e) => setForm({ ...form, guidelines: e.target.value })} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Required Documents</label><textarea className="form-control" rows={2} value={form.requiredDocuments} onChange={(e) => setForm({ ...form, requiredDocuments: e.target.value })} placeholder="Aadhaar / Passport, booking confirmation..." /></div>
            <div className="form-group"><label className="form-label">Packing Recommendations</label><textarea className="form-control" rows={2} value={form.packingRecommendations} onChange={(e) => setForm({ ...form, packingRecommendations: e.target.value })} placeholder="Light jacket, sturdy shoes, sunscreen..." /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Group Travel Rules</label><textarea className="form-control" rows={2} value={form.groupRules} onChange={(e) => setForm({ ...form, groupRules: e.target.value })} placeholder="Punctuality, mutual respect, eco-responsibility..." /></div>
            <div className="form-group"><label className="form-label">Cancellation Policy</label><textarea className="form-control" rows={2} value={form.cancellationPolicy} onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })} placeholder="Free cancellation up to 7 days prior..." /></div>
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ justifySelf: 'start', marginTop: 6 }}>
            {saving ? 'Saving...' : 'Save Travel Guidelines'}
          </button>
        </form>
      )}
    </div>
  );
}
