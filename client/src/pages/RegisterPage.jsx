import { Loader2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/common/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const { language, languages, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    preferredLanguage: language,
    ward: '',
    locality: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      setLanguage(form.preferredLanguage);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="civic-card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-civic-teal text-white">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900">Citizen Registration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create your CivicVoice account to submit and track complaints in your city.
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorState message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-sm font-semibold text-navy-800">
              Full Name *
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="civic-input mt-1"
              placeholder="e.g., Sita Devi"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-navy-800">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="civic-input mt-1"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-semibold text-navy-800">
                Phone Number (Private)
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="civic-input mt-1"
                placeholder="+91 9876543210"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold text-navy-800">
                Password * (min 8 chars)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="civic-input mt-1"
                placeholder="At least 8 characters"
              />
            </div>

            <div>
              <label htmlFor="reg-lang" className="block text-sm font-semibold text-navy-800">
                Preferred Voice Language
              </label>
              <select
                id="reg-lang"
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                className="civic-input mt-1"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-ward" className="block text-sm font-semibold text-navy-800">
                Ward (Optional)
              </label>
              <input
                id="reg-ward"
                type="text"
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                className="civic-input mt-1"
                placeholder="e.g., Ward 104"
              />
            </div>

            <div>
              <label htmlFor="reg-locality" className="block text-sm font-semibold text-navy-800">
                Locality / City (Optional)
              </label>
              <input
                id="reg-locality"
                type="text"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                className="civic-input mt-1"
                placeholder="e.g., Madhapur, Hyderabad"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="civic-btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Creating account…' : 'Create Citizen Account'}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-civic-teal hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
