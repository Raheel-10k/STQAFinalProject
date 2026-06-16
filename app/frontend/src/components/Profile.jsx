import { useState } from 'react';
import '../styles/Profile.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Profile({ user, onUpdate, onClose }) {
  const [name, setName] = useState(user.name);
  const [profileImage, setProfileImage] = useState(user.profileImage || '');
  const [saving, setSaving] = useState(false);

  const initials = (user.name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/users/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user._id, name, profileImage }),
      });
      const data = await res.json();
      if (res.ok) onUpdate(data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="profile-card fade-in" data-cy="profile-modal">
        <div className="avatar avatar-lg">{initials}</div>
        <h3>{user.name}</h3>
        <p className="email">{user.email}</p>

        <div className="profile-form">
          <label>
            Display Name
            <input
              id="profile-name" data-cy="profile-name"
              className="input" value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Profile Image URL (pseudo)
            <input
              id="profile-image" data-cy="profile-image"
              className="input" placeholder="https://example.com/avatar.png"
              value={profileImage} onChange={(e) => setProfileImage(e.target.value)}
            />
          </label>
        </div>

        <div className="profile-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            id="profile-save" data-cy="profile-save"
            className="btn btn-primary" onClick={handleSave} disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
