import { useEffect, useRef, useState } from 'react';
import { Camera, User, Mail, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import CustomerAvatar from '../customer/CustomerAvatar';
import { updateCustomerProfile, updateUserEmail, changeCustomerPassword, saveRememberedAdmin } from '../../services/authService';
import { uploadImageWithProgress } from '../../services/storageService';
import { useToast } from '../../context/ToastContext';

export default function AdminProfile({ currentUser, userProfile, onRefreshProfile }) {
  const { addToast } = useToast();
  const fileRef = useRef(null);

  const [form, setForm] = useState({ name: '', phone: '', photoUrl: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [newEmail, setNewEmail] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  const [pwdForm, setPwdForm] = useState({ newPassword: '', confirmPassword: '' });
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setForm({
        name: userProfile.name || '',
        phone: userProfile.phone || '',
        photoUrl: userProfile.photoUrl || userProfile.photo_url || ''
      });
    }
    if (currentUser?.email) setNewEmail(currentUser.email);
  }, [userProfile, currentUser]);

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return addToast('Select a valid image file.', 'error');
    if (file.size > 2 * 1024 * 1024) return addToast('Photo must be under 2 MB.', 'error');
    setUploading(true);
    try {
      const url = await uploadImageWithProgress(file, 'profiles');
      setForm((p) => ({ ...p, photoUrl: url }));
      await updateCustomerProfile(currentUser.uid, {
        name: form.name || userProfile?.name || 'Admin',
        phone: form.phone || userProfile?.phone || '',
        interests: userProfile?.interests || '',
        photoUrl: url
      });
      await onRefreshProfile(currentUser.uid);
      addToast('Admin profile picture updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCustomerProfile(currentUser.uid, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        interests: userProfile?.interests || '',
        photoUrl: form.photoUrl
      });
      await onRefreshProfile(currentUser.uid);
      saveRememberedAdmin({ name: form.name.trim(), email: currentUser.email });
      addToast('Admin profile updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEmailUpdate = async (e) => {
    e.preventDefault();
    if (newEmail.trim().toLowerCase() === currentUser?.email?.toLowerCase()) {
      return addToast('That is already your current email.', 'info');
    }
    setSavingEmail(true);
    try {
      await updateUserEmail(newEmail);
      addToast('Email update requested! Check your inbox to confirm the new email address.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingEmail(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) return addToast('Password must be at least 6 characters.', 'error');
    if (pwdForm.newPassword !== pwdForm.confirmPassword) return addToast('Passwords do not match.', 'error');
    setSavingPwd(true);
    try {
      await changeCustomerPassword(pwdForm.newPassword);
      setPwdForm({ newPassword: '', confirmPassword: '' });
      addToast('Password updated securely!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 22, alignItems: 'start' }}>
      <form onSubmit={handleSaveProfile} className="card" style={{ padding: 26 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid #f0e8da' }}>
          <div style={{ position: 'relative' }}>
            <CustomerAvatar src={form.photoUrl} name={form.name || 'Admin'} size={74} border="3px solid var(--ad-beige-200)" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              style={{
                position: 'absolute', right: 0, bottom: 0, width: 28, height: 28,
                borderRadius: '50%', border: '2px solid #fff', background: 'var(--ad-forest-800)',
                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
              }}
              aria-label="Upload profile picture"
            >
              <Camera size={13} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhotoPick} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.22rem' }}>{form.name || 'Administrator'}</h3>
            <span className="badge badge-sage">Administrator</span>
            <div style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)', marginTop: 4 }}>{currentUser?.email}</div>
          </div>
        </div>

        <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 12 }}><User size={16} color="var(--ad-forest-600)" /> Profile Details</h4>
        <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Phone Number</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <button type="submit" disabled={saving} className="btn btn-primary"><CheckCircle2 size={15} /> {saving ? 'Saving...' : 'Save Profile'}</button>
      </form>

      <div style={{ display: 'grid', gap: 20 }}>
        <form onSubmit={handleEmailUpdate} className="card" style={{ padding: 24 }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}><Mail size={16} color="var(--ad-forest-600)" /> Update Email Address</h4>
          <p style={{ fontSize: '0.83rem', color: 'var(--ad-text-muted)', marginBottom: 12 }}>Supabase sends a confirmation link to verify your new email.</p>
          <div className="form-group"><label className="form-label">Email Address</label><input type="email" className="form-control" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} /></div>
          <button type="submit" disabled={savingEmail} className="btn btn-outline">{savingEmail ? 'Updating...' : 'Update Email'}</button>
        </form>

        <form onSubmit={handlePasswordChange} className="card" style={{ padding: 24 }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}><Lock size={16} color="var(--ad-forest-600)" /> Change Password</h4>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showNew ? 'text' : 'password'} className="form-control" required minLength={6} value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} style={{ paddingRight: 40 }} />
              <button type="button" onClick={() => setShowNew((v) => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ad-text-muted)' }}>
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showConfirm ? 'text' : 'password'} className="form-control" required minLength={6} value={pwdForm.confirmPassword} onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} style={{ paddingRight: 40 }} />
              <button type="button" onClick={() => setShowConfirm((v) => !v)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ad-text-muted)' }}>
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={savingPwd} className="btn btn-primary" style={{ width: '100%' }}>
            <Lock size={14} /> {savingPwd ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
