import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import SearchModal from './components/SearchModal';
import Profile from './components/Profile';
import './styles/global.css';
import './styles/Chat.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('chatapp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [onlineMap, setOnlineMap] = useState({});
  const socketRef = useRef(null);

  // ── Persist user session ──────────────────────────────────────
  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('chatapp_user', JSON.stringify(userData));
  };

  const logout = () => {
    socketRef.current?.disconnect();
    setUser(null);
    setChats([]);
    setActiveChat(null);
    setMessages([]);
    localStorage.removeItem('chatapp_user');
  };

  // ── Load chat list ────────────────────────────────────────────
  const loadChats = useCallback(async () => {
    if (!user) return;
    const res = await fetch(`${API}/api/chats?userId=${user._id}`);
    const data = await res.json();
    setChats(data);
  }, [user]);

  // ── Load messages for active chat ─────────────────────────────
  const loadMessages = useCallback(async (otherUser) => {
    if (!user || !otherUser) return;
    const res = await fetch(`${API}/api/messages/${otherUser._id}?userId=${user._id}`);
    const data = await res.json();
    setMessages(data);
  }, [user]);

  // ── Socket.io setup ──────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const socket = io(API, { query: { userId: user._id } });
    socketRef.current = socket;

    socket.on('receive_message', (msg) => {
      setMessages((prev) => {
        // Only append if it's relevant to the active conversation
        // We check via closure over activeChat; use ref pattern:
        return [...prev, msg];
      });
      loadChats();
    });

    socket.on('user_status', ({ userId, online }) => {
      setOnlineMap((prev) => ({ ...prev, [userId]: online }));
    });

    socket.on('messages_read', ({ reader }) => {
      // Mark all messages sent to `reader` as read in local state
      setMessages((prev) =>
        prev.map((m) => (m.receiver === reader ? { ...m, read: true } : m))
      );
    });

    loadChats();
    return () => socket.disconnect();
  }, [user, loadChats]);

  // ── When active chat changes, load messages & mark read ──────
  useEffect(() => {
    if (!activeChat) { setMessages([]); return; }
    loadMessages(activeChat);
    // Mark messages as read
    socketRef.current?.emit('read_messages', {
      reader: user._id,
      sender: activeChat._id,
    });
  }, [activeChat, loadMessages, user]);

  // ── Filter messages to only active conversation ───────────────
  const filteredMessages = activeChat
    ? messages.filter(
        (m) =>
          (m.sender === user._id && m.receiver === activeChat._id) ||
          (m.sender === activeChat._id && m.receiver === user._id)
      )
    : [];

  // ── Send message ──────────────────────────────────────────────
  const sendMessage = () => {
    if (!msgText.trim() || !activeChat) return;
    socketRef.current.emit(
      'send_message',
      { sender: user._id, receiver: activeChat._id, text: msgText.trim() },
      (msg) => {
        if (!msg.error) {
          setMessages((prev) => [...prev, msg]);
          loadChats();
        }
      }
    );
    setMsgText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  // ── Select user from search ───────────────────────────────────
  const selectNewUser = (selectedUser) => {
    setShowSearch(false);
    setActiveChat(selectedUser);
  };

  const initials = (name) => (name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2);

  // ── Merge online status into chats ────────────────────────────
  const enrichedChats = chats.map((c) => ({
    ...c,
    online: onlineMap[c.user._id] ?? c.online,
  }));

  // ── Auth screen ───────────────────────────────────────────────
  if (!user) return <Auth onLogin={login} />;

  return (
    <div className="chat-layout">
      <Sidebar
        user={user}
        chats={enrichedChats}
        activeChat={activeChat}
        onSelectChat={(u) => setActiveChat(u)}
        onNewChat={() => setShowSearch(true)}
        onProfile={() => setShowProfile(true)}
        onLogout={logout}
      />

      <div id="chat-main" className="chat-main" data-cy="chat-main">
        {activeChat ? (
          <>
            <div id="chat-main-header" className="chat-main-header slide-in">
              <div className="avatar">{initials(activeChat.name)}</div>
              <div className="info">
                <h3>{activeChat.name}</h3>
                <div className="status-text">
                  <span className={`status-dot ${onlineMap[activeChat._id] ? 'online' : 'offline'}`} />
                  {onlineMap[activeChat._id] ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>

            <ChatWindow messages={filteredMessages} currentUserId={user._id} />

            <div className="chat-input-bar">
              <input
                id="msg-input" data-cy="msg-input"
                className="input" placeholder="Type a message…"
                value={msgText} onChange={(e) => setMsgText(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button id="msg-send" data-cy="msg-send" className="btn btn-primary" onClick={sendMessage}>
                ➤
              </button>
            </div>
          </>
        ) : (
          <div className="chat-empty fade-in">
            <div className="icon">💬</div>
            <p>Select a conversation or start a new one</p>
          </div>
        )}
      </div>

      {showSearch && (
        <SearchModal
          currentUser={user}
          onSelect={selectNewUser}
          onClose={() => setShowSearch(false)}
        />
      )}

      {showProfile && (
        <Profile
          user={user}
          onUpdate={(updated) => { login(updated); setShowProfile(false); }}
          onClose={() => setShowProfile(false)}
        />
      )}
    </div>
  );
}
