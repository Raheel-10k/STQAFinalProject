function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function Sidebar({
  user, chats, activeChat, onSelectChat, onNewChat, onProfile, onLogout,
}) {
  const initials = (name) => (name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2);

  return (
    <div id="sidebar" className="sidebar" data-cy="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <h2>Chats</h2>
        <div className="sidebar-header-actions">
          <button className="btn-icon" data-cy="btn-profile" onClick={onProfile} title="Profile">
            👤
          </button>
          <button id="btn-logout" className="btn-icon" data-cy="btn-logout" onClick={onLogout} title="Logout">
            ↪
          </button>
        </div>
      </div>

      {/* Search + Add */}
      <div className="sidebar-search">
        <input className="input" placeholder="Search chats…" data-cy="chat-search" readOnly />
        <button id="btn-new-chat" className="btn-icon" data-cy="btn-new-chat" onClick={onNewChat} title="New Chat">
          ＋
        </button>
      </div>

      {/* Chat List */}
      <div className="chat-list" data-cy="chat-list">
        {chats.length === 0 && (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No conversations yet.<br />Tap <strong>＋</strong> to start chatting!
          </div>
        )}
        {chats.map((c) => (
          <div
            key={c.user._id}
            className={`chat-item ${activeChat?._id === c.user._id ? 'active' : ''}`}
            data-cy="chat-item"
            onClick={() => onSelectChat(c.user)}
          >
            <div className="avatar">{initials(c.user.name)}</div>
            <div className="chat-item-info">
              <div className="name">
                {c.user.name}
                <span className={`status-dot ${c.online ? 'online' : 'offline'}`} />
              </div>
              <div className="preview">
                {c.lastMessage?.text || 'No messages yet'}
              </div>
            </div>
            <div className="chat-item-meta">
              <div className="time">{formatTime(c.lastMessage?.createdAt)}</div>
              {c.unreadCount > 0 && <div className="badge">{c.unreadCount}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
