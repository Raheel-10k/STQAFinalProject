import { useEffect, useRef } from 'react';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatWindow({ messages, currentUserId }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div id="messages" className="messages" data-cy="messages">
      {messages.map((m) => {
        const isSent = m.sender === currentUserId;
        return (
          <div key={m._id} className={`msg ${isSent ? 'sent' : 'received'}`} data-cy="message">
            <div>{m.text}</div>
            <div className="msg-footer">
              <span>{formatTime(m.createdAt)}</span>
              {isSent && (
                <span className={`ticks ${m.read ? 'read' : ''}`}>
                  {m.read ? '✓✓' : '✓'}
                </span>
              )}
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
