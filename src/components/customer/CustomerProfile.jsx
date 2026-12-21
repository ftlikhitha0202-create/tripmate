import { useEffect, useRef, useState } from 'react';
import {
  Camera, User, Lock, Eye, EyeOff, Plus, Trash2, Edit3, Users, AlertTriangle, CheckCircle2
} from 'lucide-react';
import CustomerAvatar from './CustomerAvatar';
import { updateCustomerProfile, changeCustomerPassword } from '../../services/authService';
import { uploadImageWithProgress } from '../../services/storageService';
import { addSavedPassenger, updateSavedPassenger, deleteSavedPassenger } from '../../services/passengerService';
import { useToast } from '../../context/ToastContext';

const EMPTY_PASSENGER = {
  fullName: '',
  age: '',
  gender: '',
  phone: '',
  idType: 'Aadhaar',
  idLast4: '',
  relationship: 'Friend'
};

export default function CustomerProfile({
  currentUser,
  userProfile,
  onRefreshProfile,
  savedPassengers,
  passengersTableMissing
}) {
  const { addToast } = useToast();
  const fileRef = useRef(null);

  // Personal info state
  const [form, setForm] = useState({
    name: '',
    phone: '',
    interests: '',
    city: '',
    dateOfBirth: '',
    emergencyContact: '',
    bio: '',
    photoUrl: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Saved passenger CRUD state
  const [passengerForm, setPassengerForm] = useState(EMPTY_PASSENGER);
  const [editingId, setEditingId] = useState(null);
  const [savingPassenger, setSavingPassenger] = useState(false);

  // Password change state
  const [pwdForm, setPwdForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (!userProfile) return;
    setForm({
      name: userProfile.name || '',
      phone: userProfile.phone || '',
      interests: userProfile.interests || '',
      city: userProfile.city || '',
      dateOfBirth: userProfile.date_of_birth || userProfile.dateOfBirth || '',
      emergencyContact: userProfile.emergency_contact || userProfile.emergencyContact || '',
      bio: userProfile.bio || '',
      photoUrl: userProfile.photoUrl || userProfile.photo_url || ''
    });
  }, [userProfile]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      addToast('Profile picture must be under 2 MB.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const dataUrl = await uploadImageWithProgress(file, 'profiles');
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
      await updateCustomerProfile(currentUser.uid, {
        name: form.name || userProfile?.name || '',
        phone: form.phone || userProfile?.phone || '',
        interests: form.interests || userProfile?.interests || '',
        photoUrl: dataUrl
      });
      await onRefreshProfile(currentUser.uid);
      addToast('Profile picture updated!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not update profile picture.', 'error');
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Full name is required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateCustomerProfile(currentUser.uid, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        interests: form.interests.trim(),
        photoUrl: form.photoUrl,
        city: form.city.trim(),
        dateOfBirth: form.dateOfBirth,
        emergencyContact: form.emergencyContact.trim(),
        bio: form.bio.trim()
      });
      await onRefreshProfile(currentUser.uid);
      if (res && res.extendedSaved === false) {
        addToast('Core profile saved! Run supabase/customer_dashboard_migration.sql to also save city, DOB, bio & emergency contact.', 'info');
      } else {
        addToast('Profile updated successfully!', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassengerSubmit = async (e) => {
    e.preventDefault();
    if (!passengerForm.fullName.trim()) return;
    setSavingPassenger(true);
    try {
      if (editingId) {
        await updateSavedPassenger(editingId, currentUser.uid, passengerForm);
        addToast('Passenger details updated!', 'success');
      } else {
        await addSavedPassenger(currentUser.uid, passengerForm);
        addToast('Passenger saved to your profile!', 'success');
      }
      setPassengerForm(EMPTY_PASSENGER);
      setEditingId(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPassenger(false);
    }
  };

  const startEditPassenger = (p) => {
    setEditingId(p.id);
    setPassengerForm({
      fullName: p.fullName || '',
      age: p.age ? String(p.age) : '',
      gender: p.gender || '',
      phone: p.phone || '',
      idType: p.idType || 'Aadhaar',
      idLast4: p.idLast4 || '',
      relationship: p.relationship || 'Friend'
    });
  };

  const handleDeletePassenger = async (id) => {
    try {
      await deleteSavedPassenger(id, currentUser.uid);
      addToast('Passenger removed.', 'info');
      if (editingId === id) {
        setEditingId(null);
        setPassengerForm(EMPTY_PASSENGER);
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      addToast('Password must be at least 6 characters long.', 'error');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      addToast('Passwords do not match.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await changeCustomerPassword(pwdForm.newPassword);
      setPwdForm({ newPassword: '', confirmPassword: '' });
      addToast('Password updated securely!', 'success');
    } catch (err) {
      addToast(err.message || 'Could not change password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="cd-section-head" style={{ marginBottom: 0 }}>
        <div>
          <h3>My Profile</h3>
          <p>Manage your personal information, profile photo, saved passengers, and account password.</p>
        </div>
      </div>

      {/* Top Row: Personal Details + Avatar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 22, alignItems: 'start' }}>
        <form onSubmit={handleProfileSave} className="card" style={{ padding: 26, gridColumn: 'span 1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 22, paddingBottom: 18, borderBottom: '1px solid #f0e8da', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <CustomerAvatar src={form.photoUrl} name={form.name || currentUser?.email} size={78} border="3px solid var(--cd-beige-200)" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploadingPhoto}
                title="Change Profile Picture"
                aria-label="Change Profile Picture"
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  border: '2px solid #fff',
                  background: 'var(--cd-forest-800)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Camera size={14} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem' }}>{form.name || 'Traveller'}</h3>
              <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.86rem' }}>{currentUser?.email}</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="btn btn-ghost btn-sm"
                style={{ marginTop: 8 }}
                disabled={uploadingPhoto}
              >
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
              </button>
            </div>
          </div>

          <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 }}>
            <User size={17} color="var(--cd-forest-600)" /> Personal Information
          </h4>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address (Read-only)</label>
              <input className="form-control" value={currentUser?.email || ''} disabled style={{ background: 'var(--cd-beige-50)', color: 'var(--cd-text-muted)' }} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
            </div>
            <div className="form-group">
              <label className="form-label">City / Hometown</label>
              <input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Bengaluru" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input type="date" className="form-control" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Emergency Contact</label>
              <input className="form-control" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} placeholder="Name & phone number" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Travel Interests</label>
            <input className="form-control" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} placeholder="Beaches, Trekking, Photography, Heritage..." />
          </div>

          <div className="form-group">
            <label className="form-label">Short Bio (Optional)</label>
            <textarea className="form-control" rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell fellow travellers a little about your travel style..." />
          </div>

          <button type="submit" disabled={savingProfile} className="btn btn-primary">
            <CheckCircle2 size={16} /> {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Change Password Card */}
        <form onSubmit={handlePasswordChange} className="card" style={{ padding: 26 }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
            <Lock size={17} color="var(--cd-forest-600)" /> Change Password
          </h4>
          <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.86rem', marginBottom: 18 }}>
            Update your TripMate password securely through Supabase Authentication.
          </p>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showNewPwd ? 'text' : 'password'}
                className="form-control"
                required
                minLength={6}
                placeholder="Min 6 characters"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((v) => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cd-text-muted)' }}
                aria-label="Toggle new password visibility"
              >
                {showNewPwd ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirmPwd ? 'text' : 'password'}
                className="form-control"
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPwd((v) => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cd-text-muted)' }}
                aria-label="Toggle confirm password visibility"
              >
                {showConfirmPwd ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={savingPwd} className="btn btn-outline" style={{ width: '100%' }}>
            <Lock size={15} /> {savingPwd ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Saved Passenger Details */}
      <div className="card" style={{ padding: 26 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.25rem', marginBottom: 6 }}>
          <Users size={19} color="var(--cd-forest-600)" /> Saved Passenger Details
        </h3>
        <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.87rem', marginBottom: 18 }}>
          Save frequent co-travellers to keep passenger details handy for future group bookings.
        </p>

        {passengersTableMissing && (
          <div className="cd-notice" style={{ marginBottom: 16 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Database Setup Required:</strong> Run <code>supabase/customer_dashboard_migration.sql</code> in your Supabase SQL Editor to enable the private <code>public.saved_passengers</code> table.
            </div>
          </div>
        )}

        <form onSubmit={handlePassengerSubmit} className="cd-info-box" style={{ marginBottom: 20 }}>
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Full Name</label>
              <input className="form-control" required value={passengerForm.fullName} onChange={(e) => setPassengerForm({ ...passengerForm, fullName: e.target.value })} placeholder="Passenger full name" />
            </div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Age</label>
              <input type="number" min={1} max={100} className="form-control" value={passengerForm.age} onChange={(e) => setPassengerForm({ ...passengerForm, age: e.target.value })} placeholder="e.g. 26" />
            </div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Gender</label>
              <select className="form-control" value={passengerForm.gender} onChange={(e) => setPassengerForm({ ...passengerForm, gender: e.target.value })}>
                <option value="">Select</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Phone</label>
              <input className="form-control" value={passengerForm.phone} onChange={(e) => setPassengerForm({ ...passengerForm, phone: e.target.value })} placeholder="+91 ..." />
            </div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">ID Type</label>
              <select className="form-control" value={passengerForm.idType} onChange={(e) => setPassengerForm({ ...passengerForm, idType: e.target.value })}>
                <option value="Aadhaar">Aadhaar</option>
                <option value="Passport">Passport</option>
                <option value="Driving License">Driving License</option>
                <option value="Voter ID">Voter ID</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">ID Last 4 Digits</label>
              <input className="form-control" maxLength={4} value={passengerForm.idLast4} onChange={(e) => setPassengerForm({ ...passengerForm, idLast4: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="e.g. 4821" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <button type="submit" disabled={savingPassenger || passengersTableMissing} className="btn btn-primary btn-sm">
              <Plus size={14} /> {savingPassenger ? 'Saving...' : editingId ? 'Update Passenger' : 'Add Passenger'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => { setEditingId(null); setPassengerForm(EMPTY_PASSENGER); }}
                className="btn btn-ghost btn-sm"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        {savedPassengers.length === 0 ? (
          <p style={{ color: 'var(--cd-text-muted)', fontSize: '0.89rem' }}>No saved passengers yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {savedPassengers.map((p) => (
              <div key={p.id} className="cd-forest-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ fontSize: '0.86rem' }}>
                  <strong style={{ color: 'var(--cd-forest-900)', fontSize: '0.94rem' }}>{p.fullName}</strong>
                  <div style={{ color: 'var(--cd-text-secondary)', marginTop: 3 }}>
                    {[p.age ? `Age ${p.age}` : '', p.gender, p.phone].filter(Boolean).join(' · ') || 'No extra details'}
                  </div>
                  {p.idType && p.idLast4 && (
                    <div style={{ color: 'var(--cd-text-muted)', fontSize: '0.78rem', marginTop: 2 }}>
                      {p.idType}: •••• {p.idLast4}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" onClick={() => startEditPassenger(p)} className="btn btn-ghost btn-sm" style={{ padding: '6px 8px' }} aria-label="Edit passenger">
                    <Edit3 size={13} />
                  </button>
                  <button type="button" onClick={() => handleDeletePassenger(p.id)} className="btn btn-danger btn-sm" style={{ padding: '6px 8px' }} aria-label="Delete passenger">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
