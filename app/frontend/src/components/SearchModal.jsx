import { useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function SearchModal({ currentUser, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = await fetch(`${API}/api/users/search?email=${encodeURIComponent(query.trim())}`);
    const data = await res.json();
    setResults(data.filter((u) => u._id !== currentUser._id));
    setSearched(true);
  };

  const initials = (name) => (name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2);

  return (
    <div className="search-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div id="search-modal" className="search-modal fade-in" data-cy="search-modal">
        <h3>Find a User</h3>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px' }}>
          <input
            id="search-email" data-cy="search-email"
            className="input" placeholder="Search by email…"
            value={query} onChange={(e) => setQuery(e.target.value)} autoFocus
          />
          <button data-cy="search-btn" className="btn btn-primary" type="submit">Search</button>
        </form>

        <div className="search-results" data-cy="search-results">
          {results.map((u) => (
            <div id="search-result" key={u._id} className="search-result-item" data-cy="search-result" onClick={() => onSelect(u)}>
              <div className="avatar">{initials(u.name)}</div>
              <div>
                <div className="name">{u.name}</div>
                <div className="email">{u.email}</div>
              </div>
            </div>
          ))}
          {searched && results.length === 0 && (
            <div className="search-no-result">No users found</div>
          )}
        </div>
      </div>
    </div>
  );
}
