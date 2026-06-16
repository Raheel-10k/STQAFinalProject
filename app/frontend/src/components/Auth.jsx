import { useState } from 'react';
import '../styles/Auth.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function Auth({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isSignup ? '/api/auth/signup' : '/api/auth/login';
    const body = isSignup ? { name, email, password } : { email, password };

    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      onLogin(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggle = () => { setIsSignup(!isSignup); setError(''); };

  return (
    <div className="auth-page">
      <div className="auth-card glass fade-in">
        <h1 id="auth-title">{isSignup ? 'Create Account' : 'Welcome Back'}</h1>
        <p>{isSignup ? 'Sign up to start chatting' : 'Log in to continue'}</p>

        {error && <div id="auth-error" className="auth-error" data-cy="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <input
              id="signup-name" data-cy="input-name"
              className="input" placeholder="Full Name"
              value={name} onChange={(e) => setName(e.target.value)} required
            />
          )}
          <input
            id="auth-email" data-cy="input-email" type="email"
            className="input" placeholder="Email"
            value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <input
            id="auth-password" data-cy="input-password" type="password"
            className="input" placeholder="Password"
            value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          <button id="auth-submit" data-cy="btn-submit" className="btn btn-primary" type="submit">
            {isSignup ? 'Sign Up' : 'Log In'}
          </button>
        </form>

        <div className="auth-toggle">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <span id="auth-toggle" data-cy="auth-toggle" onClick={toggle}>{isSignup ? 'Log In' : 'Sign Up'}</span>
        </div>
      </div>
    </div>
  );
}
