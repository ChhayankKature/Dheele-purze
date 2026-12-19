import React, { useState, useMemo, useEffect, useRef, useContext, createContext } from 'react';
import {
  Search, MapPin, Phone, ShieldCheck, AlertCircle, Clock, Eye, EyeOff, CheckCircle2, XCircle,
  Bell, Menu, X, LogOut, Plus, ArrowLeft, ArrowRight, Package, ShoppingCart, Settings, Trash2,
  HelpCircle, Check, Layers, Wrench, Zap, Cog, Disc, Gauge, Hammer, Box, Users, BarChart3,
  Sun, Moon, Edit3, ChevronDown, Mail, Lock, Store, Factory, User as UserIcon, ImagePlus,
  Camera, TrendingUp, Upload, Loader2,
} from 'lucide-react';
import { api, uploadApi, setToken, setOnExpired, toCard, SERVER_CATEGORY } from './api';

// ==========================================
// 1. THEME, LANGUAGE & DEMO DATA
// ==========================================
// Light = off-white + teal, Dark = black + amber. Tokens live in src/index.css.
type Theme = 'light' | 'dark';
const ThemeCtx = createContext<{ dark: boolean; toggle: () => void }>({ dark: false, toggle: () => {} });
const useTheme = () => useContext(ThemeCtx);

// Hindi is used sparingly: only on the labels people tap most (search, call, request, verify...).
// "EN" shows "English / हिंदी" on those labels, "हिं" shows the Hindi alone. Everything else stays English.
type Lang = 'en' | 'hi';
const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });
const useLang = () => useContext(LangCtx);
function Bi({ en, hi }: { en: string; hi: string }) {
  const { lang } = useLang();
  return <>{lang === 'hi' ? hi : `${en} / ${hi}`}</>;
}

const DEMO_OTP = '123456';

const DEMO_ACCOUNTS = {
  buyer: { email: 'demo.buyer@dheelepurze.in', password: 'Demo@12345' },
  retailer: { email: 'demo.retailer@dheelepurze.in', password: 'Demo@12345' },
};

const mockAuthService = {
  sendOTP: async () => {
    await new Promise((r) => setTimeout(r, 350));
    return { ok: true, otpHint: DEMO_OTP };
  },
  verifyOTP: async (code) => {
    await new Promise((r) => setTimeout(r, 350));
    return code === DEMO_OTP ? { ok: true } : { ok: false, error: 'Invalid OTP. Use 123456.' };
  },
  resetPassword: async () => {
    await new Promise((r) => setTimeout(r, 350));
    return { ok: true };
  },
};

const ROLE_OPTIONS = [
  { id: 'individual', title: 'User', desc: 'Browse parts and contact sellers for personal needs.', icon: Users },
  { id: 'factory', title: 'Factory', desc: 'Factories, repair shops, and buyers finding spare parts locally.', icon: ShoppingCart },
  { id: 'retailer', title: 'Retailer / Merchant', desc: 'Retailers, wholesalers, and distributors listing & verifying stock.', icon: Package },
];

const CATEGORIES = [
  { id: 'bearings', name: 'Bearings', short: 'Bearings', icon: Disc },
  { id: 'motors', name: 'Motors', short: 'Motors', icon: Zap },
  { id: 'electrical', name: 'Electrical Components', short: 'Electrical', icon: Gauge },
  { id: 'tools', name: 'Industrial Tools', short: 'Tools', icon: Hammer },
  { id: 'pumps', name: 'Pumps', short: 'Pumps', icon: Cog },
  { id: 'fasteners', name: 'Fasteners', short: 'Fasteners', icon: Box },
  { id: 'belts', name: 'Belts and Pulleys', short: 'Belts', icon: Layers },
  { id: 'mechanical', name: 'Mechanical Components', short: 'Mechanical', icon: Wrench },
];

const POPULAR_SEARCHES = ['M8 bolt', 'Hex nut', 'Washer', '6205 bearing', 'V-belt'];

// part photos (public/parts). backend category -> picture; categories without a photo get an icon tile.
function partPhoto(item, dark: boolean) {
  const t = dark ? 'dark' : 'light';
  const c = item.brand;
  const label = `${item.productName} ${item.partNumber}`.toLowerCase();
  if (c === 'bearing') return `/parts/${/spherical|222\d\d|self.?align/.test(label) ? 'bearing-spherical' : 'bearing-deep'}-${t}.jpg`;
  if (['bolt', 'nut', 'screw', 'washer'].includes(c)) return `/parts/fasteners-box-${t}.jpg`;
  return null;
}

// ==========================================
// 2. REUSABLE UI COMPONENTS
// ==========================================
function DheelePurzeLogo({ sub = '' }) {
  return (
    <div className="flex items-center gap-2.5 select-none shrink-0 whitespace-nowrap">
      <Settings className="w-7 h-7 dp-brand-text shrink-0" strokeWidth={1.6} aria-hidden />
      <div className="leading-tight">
        <div className="dp-display text-[17px] dp-ink" style={{ fontWeight: 700 }}>Dheele Purze</div>
        {sub && <div className="text-[9px] font-medium tracking-[.14em] uppercase dp-muted mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function ThemeToggle({ className = '' }) {
  const { dark, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className={`w-9 h-9 rounded-full dp-pillbtn justify-center hover:opacity-80 ${className}`}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle light and dark mode"
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="dp-seg" role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      <button type="button" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')}>हिं</button>
    </div>
  );
}

function AuthInput({ label, error, icon: Icon = null, className = '', ...props }: any) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold dp-ink">{label}</label>}
      <div className="relative">
        {Icon && <Icon className="w-4 h-4 dp-muted absolute left-3 top-1/2 -translate-y-1/2" />}
        <input
          {...props}
          className={`dp-input w-full h-11 ${Icon ? 'pl-9' : 'pl-3.5'} pr-3.5 text-sm ${error ? '!border-red-400' : ''} ${className}`}
        />
      </div>
      {error && <p className="text-xs dp-bad-text">{error}</p>}
    </div>
  );
}

function PasswordInput({ label, error, aside = null, icon = true, ...props }: any) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      {(label || aside) && (
        <div className="flex items-center justify-between">
          {label && <label className="block text-xs font-semibold dp-ink">{label}</label>}
          {aside}
        </div>
      )}
      <div className="relative">
        {icon && <Lock className="w-4 h-4 dp-muted absolute left-3 top-1/2 -translate-y-1/2" />}
        <input
          {...props}
          type={show ? 'text' : 'password'}
          autoComplete={props.autoComplete || 'current-password'}
          className={`dp-input w-full h-11 ${icon ? 'pl-9' : 'pl-3.5'} pr-10 text-sm ${error ? '!border-red-400' : ''}`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 top-1/2 -translate-y-1/2 dp-muted dp-hover-ink"
          aria-label="Toggle password visibility"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs dp-bad-text">{error}</p>}
    </div>
  );
}

function AuthButton({ loading = false, children, variant = 'primary', className = '', ...props }: any) {
  const styles = variant === 'primary' ? 'dp-btn' : 'dp-btn-ghost';
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`w-full h-11 px-4 text-sm transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${styles} ${className}`}
    >
      {loading && <span className="w-4 h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />}
      {children}
    </button>
  );
}

// freshness / verification pill. English only: it is a status, not an action.
function StockBadge({ status, stage }: any) {
  if (status === 'unavailable') {
    return <span className="dp-pill dp-pill-bad"><XCircle className="w-3 h-3" />Unavailable</span>;
  }
  if (stage) {
    if (stage === 'Latest' || stage === 'Recent') {
      return <span className="dp-pill dp-pill-ok"><CheckCircle2 className="w-3 h-3" />Verified · {stage}</span>;
    }
    if (stage === 'Unverified') {
      return <span className="dp-pill dp-pill-warn"><AlertCircle className="w-3 h-3" />Not recently verified</span>;
    }
    return <span className="dp-pill dp-pill-warn"><Clock className="w-3 h-3" />{stage}</span>;
  }
  if (status === 'verified') {
    return <span className="dp-pill dp-pill-ok"><CheckCircle2 className="w-3 h-3" />Verified</span>;
  }
  return <span className="dp-pill dp-pill-warn"><AlertCircle className="w-3 h-3" />Not recently verified</span>;
}

function PartImage({ item, className = '' }) {
  const { dark } = useTheme();
  // the retailer's own uploaded photo wins; otherwise the stock part picture
  const src = item.imageUrl || partPhoto(item, dark);
  if (!src) {
    const Icon = item.brand === 'belt' ? Layers : Package;
    return (
      <div className={`flex items-center justify-center dp-brand-soft ${className}`}>
        <Icon className="w-10 h-10 dp-brand-text opacity-70" strokeWidth={1.4} />
      </div>
    );
  }
  return <img src={src} alt={item.productName} loading="lazy" className={`object-cover w-full ${className}`} />;
}

// small square photo for lists: uploaded photo, else stock picture, else an icon
function ItemThumb({ item, className = 'w-12 h-12' }) {
  const { dark } = useTheme();
  const src = item.imageUrl || partPhoto(item, dark);
  return src ? (
    <img src={src} alt={item.productName} loading="lazy" className={`${className} rounded-lg object-cover border dp-bd shrink-0`} />
  ) : (
    <div className={`${className} rounded-lg flex items-center justify-center dp-brand-soft shrink-0`}>
      <Package className="w-1/2 h-1/2 dp-brand-text opacity-70" strokeWidth={1.4} />
    </div>
  );
}

// ==========================================
// 3. AUTHENTICATION FLOW
// ==========================================
function AuthLayout({ children, maxWidth = 'max-w-[440px]' }) {
  const { dark } = useTheme();
  const t = dark ? 'dark' : 'light';
  return (
    <div className="min-h-screen flex dp-page dp-grid relative">
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <LangToggle />
        <ThemeToggle />
      </div>

      <div className="hidden lg:flex lg:w-[52%] p-12 xl:p-16 flex-col justify-between border-r">
        <DheelePurzeLogo sub="Hyperlocal Industrial Exchange • Nagpur • MIDC Hingna" />

        <div className="space-y-7 max-w-lg">
          <span className="dp-pill dp-pill-ok" style={{ background: 'var(--surface)', color: 'var(--muted)', border: '1px solid var(--line)' }}>
            <span className="dp-dot" style={{ background: 'var(--ok-ink)' }} />
            Live network across Nagpur MIDC Hingna, Wadi &amp; Central Ave
          </span>
          <h1 className="text-[44px] xl:text-5xl leading-[1.08] dp-ink">
            Precision parts sourcing without the downtime.
          </h1>
          <p className="text-[15px] leading-relaxed dp-muted max-w-md">
            Connect directly with verified industrial stockists in Nagpur. Real-time counter checks, transparent pricing, and zero cold calls.
          </p>

          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              ['142+', 'Verified Shops', Store],
              ['18m', 'Avg. Response', Clock],
              ['96.4%', 'Stock Accuracy', CheckCircle2],
            ].map(([value, label, Icon]: any) => (
              <div key={label} className="dp-card p-3.5">
                <div className="flex items-start justify-between">
                  <div className="dp-display text-2xl dp-ink">{value}</div>
                  <Icon className="w-3.5 h-3.5 dp-muted" />
                </div>
                <div className="text-[11px] dp-muted mt-1">{label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md">
            {['bearing-deep', 'bearing-spherical', 'fasteners-box'].map((n) => (
              <div key={n} className="dp-card overflow-hidden">
                <img src={`/parts/${n}-${t}.jpg`} alt="" className="w-full h-20 object-cover" />
              </div>
            ))}
          </div>
        </div>

        <div className="text-[11px] dp-muted border-t pt-4 max-w-lg">
          Dheele Purze Hyperlocal Industrial Exchange • Nagpur Network
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className={`w-full ${maxWidth} dp-card p-6 sm:p-8`}>
          <div className="lg:hidden mb-6">
            <DheelePurzeLogo />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function LoginForm({ onSuccess, onRegister, onForgot }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<'factory' | 'retailer'>('factory');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState('');
  const [error, setError] = useState('');

  const signIn = async (email, pass) => {
    const res = await api('/auth/login', 'POST', { email, password: pass });
    setToken(res.token);
    onSuccess(res.user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email/mobile and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(identifier.trim(), password);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const demo = async (kind: 'buyer' | 'retailer') => {
    setError('');
    setDemoLoading(kind);
    try {
      await signIn(DEMO_ACCOUNTS[kind].email, DEMO_ACCOUNTS[kind].password);
    } catch (err) {
      setError(
        /Invalid/i.test(err.message)
          ? 'Demo accounts are not set up yet. Run "npm run seed" inside the backend folder once.'
          : err.message
      );
      setDemoLoading('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="text-center">
        <h2 className="text-2xl dp-ink">Welcome back</h2>
        <p className="text-[13px] dp-muted mt-1">Access live stock verification &amp; orders.</p>
      </div>

      <div className="dp-seg w-full grid grid-cols-2" role="group" aria-label="Account type">
        <button type="button" aria-pressed={tab === 'factory'} onClick={() => setTab('factory')} className="flex items-center justify-center gap-1.5">
          <Factory className="w-3.5 h-3.5" /> Factory / Buyer
        </button>
        <button type="button" aria-pressed={tab === 'retailer'} onClick={() => setTab('retailer')} className="flex items-center justify-center gap-1.5">
          <Store className="w-3.5 h-3.5" /> Shop / Retailer
        </button>
      </div>

      {error && <div className="dp-err text-xs">{error}</div>}

      <AuthInput
        label="Work Email"
        icon={Mail}
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        placeholder="name@company.in or mobile"
        autoComplete="username"
      />
      <PasswordInput
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter password"
        aside={<button type="button" onClick={onForgot} className="text-xs font-semibold dp-link">Forgot?</button>}
      />
      <label className="flex items-center gap-2 text-xs dp-muted cursor-pointer">
        <input type="checkbox" defaultChecked className="rounded" />
        Remember me
      </label>

      <AuthButton type="submit" loading={loading}>
        Sign in to Dheele Purze <ArrowRight className="w-4 h-4" />
      </AuthButton>

      <div className="flex items-center gap-3 text-[10px] tracking-[.14em] uppercase dp-muted">
        <span className="flex-1 border-t" /> Quick preview • one-click demo <span className="flex-1 border-t" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => demo('buyer')} disabled={!!demoLoading} className="dp-btn-ghost h-10 text-xs flex items-center justify-center gap-1.5 disabled:opacity-60">
          <Users className="w-3.5 h-3.5" /> {demoLoading === 'buyer' ? 'Signing in…' : 'Demo Buyer'}
        </button>
        <button type="button" onClick={() => demo('retailer')} disabled={!!demoLoading} className="dp-btn-ghost h-10 text-xs flex items-center justify-center gap-1.5 disabled:opacity-60">
          <Store className="w-3.5 h-3.5" /> {demoLoading === 'retailer' ? 'Signing in…' : 'Demo Retailer'}
        </button>
      </div>

      <p className="text-center text-xs dp-muted">
        New to Dheele Purze?{' '}
        <button type="button" onClick={() => onRegister(tab)} className="font-semibold dp-link">
          Create an account
        </button>
      </p>
    </form>
  );
}

function RegisterForm({ initial, serverError, onNext, onBack, defaultRole = '' }) {
  const [step, setStep] = useState(initial ? 2 : 1);
  const [role, setRole] = useState(initial?.role || defaultRole || '');
  const [name, setName] = useState(initial?.name || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [mobile, setMobile] = useState(initial?.mobile || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [businessName, setBusinessName] = useState(initial?.businessName || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [latitude, setLatitude] = useState(initial?.latitude || '');
  const [longitude, setLongitude] = useState(initial?.longitude || '');
  const [openingHours, setOpeningHours] = useState(initial?.openingHours || '');
  const [error, setError] = useState(serverError || '');
  const isBusiness = role === 'factory' || role === 'retailer';
  const roleInfo = ROLE_OPTIONS.find((r) => r.id === role);

  const rules = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { label: 'One number (0-9)', met: /\d/.test(password) },
    { label: 'One special character (@$!%*?&#)', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const allRulesMet = rules.every((r) => r.met);
  const passwordsMatch = confirm.length > 0 && password === confirm;

  const useMyLocation = () => {
    setError('');
    if (!navigator.geolocation) return setError('Location is not available. Type it in instead.');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLatitude(p.coords.latitude.toFixed(6));
        setLongitude(p.coords.longitude.toFixed(6));
      },
      () => setError('Could not get your location. Type it in instead.')
    );
  };

  if (step === 1) {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold dp-ink">Create account</h2>
          <p className="text-sm dp-muted mt-1">Step 1 of 3 • Who are you?</p>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {ROLE_OPTIONS.map((r) => {
            const Icon = r.icon;
            const active = role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setRole(r.id)}
                className={`p-3.5 rounded-xl border text-left transition flex items-start gap-3 ${
                  active ? 'dp-bd-brand dp-brand-soft' : 'dp-bd hover:opacity-90'
                }`}
              >
                <div className={`p-2 rounded-lg ${active ? 'dp-brand-bg' : 'dp-soft dp-ink'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold dp-ink">{r.title}</div>
                  <div className="text-xs dp-muted mt-0.5">{r.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
        <AuthButton type="button" disabled={!role} onClick={() => setStep(2)}>Continue</AuthButton>
        <p className="text-center text-xs dp-muted">
          Already have an account?{' '}
          <button type="button" onClick={onBack} className="font-semibold dp-link hover:underline">
            Sign in
          </button>
        </p>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobileRegex = /^[6-9]\d{9}$/;
    if (!name.trim()) return setError('Please enter your full name.');
    if (!emailRegex.test(email.trim())) return setError('Please enter a valid email address.');
    if (!mobileRegex.test(mobile)) return setError('Please enter a valid 10-digit Indian mobile number (starts with 6-9).');
    if (isBusiness && (!businessName.trim() || !address.trim() || latitude === '' || longitude === ''))
      return setError('Please enter business name, address and location.');
    if (!allRulesMet) return setError('Please meet all password requirements below.');
    if (password !== confirm) return setError('Passwords do not match.');
    setError('');
    onNext({
      role,
      name: name.trim(),
      email: email.trim(),
      mobile,
      password,
      ...(isBusiness && {
        businessName: businessName.trim(),
        address: address.trim(),
        latitude,
        longitude,
        openingHours: openingHours.trim(),
      }),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold dp-ink">Create account</h2>
        <p className="text-sm dp-muted mt-1">
          Step 2 of 3 • {roleInfo?.title} details{' '}
          <button type="button" onClick={() => setStep(1)} className="font-semibold dp-link hover:underline">
            Change
          </button>
        </p>
      </div>
      {error && <div className="dp-err text-xs">{error}</div>}
      <AuthInput label="Full name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Rajesh Sharma" />
      <AuthInput label="Email address" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="you@company.in" />
      <AuthInput label="Mobile number" value={mobile} onChange={(e) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); setError(''); }} placeholder="9876543210" />
      {isBusiness && (
        <>
          <AuthInput label="Business / Shop name" value={businessName} onChange={(e) => { setBusinessName(e.target.value); setError(''); }} placeholder="e.g. Bharat Industrial Stores" />
          <AuthInput label="Address" value={address} onChange={(e) => { setAddress(e.target.value); setError(''); }} />
          <div className="grid grid-cols-2 gap-3">
            <AuthInput label="Latitude" type="number" value={latitude} onChange={(e) => { setLatitude(e.target.value); setError(''); }} />
            <AuthInput label="Longitude" type="number" value={longitude} onChange={(e) => { setLongitude(e.target.value); setError(''); }} />
          </div>
          <button type="button" onClick={useMyLocation} className="text-xs font-semibold dp-link hover:underline">
            Use my current location
          </button>
          <AuthInput label="Opening hours (optional)" value={openingHours} onChange={(e) => setOpeningHours(e.target.value)} placeholder="9:00 AM – 7:00 PM" />
        </>
      )}
      <div className="space-y-2">
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(''); }}
          placeholder="Create a strong password"
        />
        {password.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 px-1 pt-0.5">
            {rules.map((rule) => (
              <div
                key={rule.label}
                className={`flex items-center gap-1.5 text-[11px] ${
                  rule.met ? 'dp-ok-text font-medium' : 'dp-muted'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${rule.met ? 'dp-ok-text' : 'dp-muted'}`} />
                <span>{rule.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-1">
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => { setConfirm(e.target.value); setError(''); }}
          placeholder="Re-enter password"
        />
        {confirm.length > 0 && (
          <p className={`text-[11px] px-1 ${passwordsMatch ? 'dp-ok-text font-medium' : 'dp-bad-text'}`}>
            {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
          </p>
        )}
      </div>
      <AuthButton type="submit">Continue to OTP</AuthButton>
      <p className="text-center text-xs dp-muted">
        Already have an account?{' '}
        <button type="button" onClick={onBack} className="font-semibold dp-link hover:underline">
          Sign in
        </button>
      </p>
    </form>
  );
}

function OTPVerification({ onVerified, onBack, title = 'Verify OTP' }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(30);
  const inputsRef = useRef([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const updateDigit = (i, val) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    setError('');
    if (clean && i < 5) {
      inputsRef.current[i + 1]?.focus();
    }
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      inputsRef.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    inputsRef.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleResend = async () => {
    setError('');
    await mockAuthService.sendOTP();
    setCountdown(30);
    setDigits(['', '', '', '', '', '']);
    inputsRef.current[0]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (digits.join('').length < 6) {
      setError('Please enter all 6 digits. Demo OTP: 123456');
      return;
    }
    setLoading(true);
    setError('');
    const res = await mockAuthService.verifyOTP(digits.join(''));
    setLoading(false);
    if (res.ok) onVerified();
    else setError(res.error);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold dp-ink">{title}</h2>
        <p className="text-sm dp-muted mt-1">
          Enter the 6-digit code sent to your mobile/email. <span className="dp-link font-medium">(Demo: 123456)</span>
        </p>
      </div>
      {error && <div className="dp-err text-xs">{error}</div>}
      <div className="grid grid-cols-6 gap-1.5 sm:gap-3" onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { inputsRef.current[i] = el; }}
            value={d}
            onChange={(e) => updateDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            inputMode="numeric"
            className="dp-input h-12 sm:h-14 text-center text-lg font-bold tabular-nums"
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-xs dp-muted">
        <span>Didn&apos;t receive the code?</span>
        {countdown > 0 ? (
          <span className="tabular-nums font-medium">Resend in {countdown}s</span>
        ) : (
          <button type="button" onClick={handleResend} className="font-semibold dp-link hover:underline">
            Resend OTP
          </button>
        )}
      </div>
      <AuthButton type="submit" loading={loading}>Verify &amp; Continue</AuthButton>
      <button type="button" onClick={onBack} className="w-full text-xs font-semibold dp-muted dp-hover-ink">
        Back
      </button>
    </form>
  );
}

function ResetPasswordForm({ onDone, onBack }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    await mockAuthService.resetPassword();
    setLoading(false);
    setDone(true);
  };

  if (done) {
    return (
      <div className="space-y-5 text-center">
        <div className="w-12 h-12 rounded-full dp-pill-ok dp-ok-text flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold dp-ink">Password updated</h2>
          <p className="text-sm dp-muted mt-1">You can now sign in with your new password.</p>
        </div>
        <AuthButton onClick={onDone}>Back to Sign in</AuthButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold dp-ink">Create new password</h2>
        <p className="text-sm dp-muted mt-1">Enter a strong new password for your account.</p>
      </div>
      {error && <div className="dp-err text-xs">{error}</div>}
      <PasswordInput label="New password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} placeholder="Minimum 8 characters" />
      <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(''); }} placeholder="Re-enter new password" />
      <AuthButton type="submit" loading={loading}>Reset Password</AuthButton>
      <button type="button" onClick={onBack} className="w-full text-xs font-semibold dp-muted dp-hover-ink">
        Back to Sign in
      </button>
    </form>
  );
}

const EMPTY_ITEM = {
  productId: '', itemCode: '', listedQty: '10', price: '', condition: 'new',
  code: '', name: '', category: 'bolt', size: '', lengthMm: '',
};

// ==========================================
// 4. MAIN DASHBOARD (BUYER / SELLER / ADMIN)
// ==========================================
function AuthenticatedDashboard({ user, onLogout }) {
  const isRetailer = user.role === 'retailer';
  const activeMode = isRetailer ? 'seller' : 'buyer';
  const [activeNav, setActiveNav] = useState(isRetailer ? 'overview' : 'search');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sellers, setSellers] = useState([]); // search results, nearest first
  const [closestId, setClosestId] = useState(null);
  const [searching, setSearching] = useState(false);
  const [tick, setTick] = useState(0); // bumps every minute so ages and stages stay current
  const [userLoc, setUserLoc] = useState(null); // { lat, lng } of the person searching
  const [locStatus, setLocStatus] = useState('idle'); // idle | asking | ok | saved | denied
  const [myItems, setMyItems] = useState([]); // this retailer's own listings
  const [catalogue, setCatalogue] = useState([]);
  const [ocrFile, setOcrFile] = useState(null);
  const [ocrPreview, setOcrPreview] = useState('');
  const [ocrRows, setOcrRows] = useState([]);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [summary, setSummary] = useState(null);
  const [summaryMonth, setSummaryMonth] = useState(new Date().getMonth() + 1);
  const [summaryYear, setSummaryYear] = useState(new Date().getFullYear());
  const [saleItemId, setSaleItemId] = useState('');
  const [saleQty, setSaleQty] = useState('1');


  const [emailAlerts, setEmailAlerts] = useState(() => {
    try { return localStorage.getItem('sparelink_email_alerts') !== 'false'; } catch { return true; }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sparelink_email_alerts', String(emailAlerts));
    } catch {}
  }, [emailAlerts]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('nearest');

  // Overview dropdowns + outside-click ref
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Detail & modal state (using IDs so updates stay synced)
  const [selectedProductId, setSelectedProductId] = useState(null);
  const selectedProduct = useMemo(
    () => [...sellers, ...myItems].find((s) => s.id === selectedProductId) || null,
    [sellers, myItems, selectedProductId]
  );

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [newProduct, setNewProduct] = useState(EMPTY_ITEM);
  // item photo in the add/edit form: the chosen file, its preview, and whether to delete the saved one
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [verifyDraftQty, setVerifyDraftQty] = useState({});
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Theme tokens (light teal / dark amber) are CSS variables in src/index.css
  const cardCls = 'dp-card';
  const headingCls = 'dp-ink';
  const mutedCls = 'dp-muted';
  const borderCls = 'dp-bd';
  const inputCls = 'dp-input';

  // each account type only sees the tabs it needs
  const SIDEBAR_ITEMS = useMemo(() => {
    if (isRetailer) {
      return [
        { id: 'overview', label: 'Overview', hi: '', icon: BarChart3 },
        { id: 'inventory', label: 'My Shop', hi: 'मेरी दुकान', icon: Package },
        { id: 'stock_verify', label: 'Stock Verification', hi: 'स्टॉक पुष्टि', icon: ShieldCheck },
        { id: 'stock_photo', label: 'Photo Stock Entry', hi: 'फोटो से स्टॉक', icon: Camera },
        { id: 'monthly_summary', label: 'Monthly Summary', hi: 'मासिक बिक्री', icon: TrendingUp },
        { id: 'settings', label: 'Settings', hi: '', icon: Settings },
      ];
    }
    return [
      { id: 'search', label: 'Browse Parts', hi: 'पुर्ज़े', icon: Search },
      { id: 'settings', label: 'Settings', hi: '', icon: Settings },
    ];
  }, [isRetailer]);

  // the server already sorts nearest first; these only re-sort or filter what came back
  const visibleResults = useMemo(() => {
    const list = verifiedOnly ? sellers.filter((x) => x.status === 'verified') : [...sellers];
    if (sortBy === 'price') list.sort((x, y) => (x.price ?? 999999) - (y.price ?? 999999));
    if (sortBy === 'confirmed') list.sort((x, y) => (y.confirmedQty ?? -1) - (x.confirmedQty ?? -1));
    return list;
  }, [sellers, verifiedOnly, sortBy]);

  // a retailer's own catalogue and listings; reloads every minute so stages stay current
  const loadData = async () => {
    if (!isRetailer) return;
    try {
      const [products, mine] = await Promise.all([api('/products'), api('/inventory')]);
      setCatalogue(products);
      setMyItems(mine.map((i) => toCard(i, user, user)));
    } catch (err) {
      notify(err.message);
    }
  };

  const loadMonthlySummary = async () => {
    try {
      const data = await api(`/sales/summary?month=${summaryMonth}&year=${summaryYear}`);
      setSummary(data);
    } catch (err) { notify(err.message); }
  };

  useEffect(() => {
    if (isRetailer && activeNav === 'monthly_summary') loadMonthlySummary();
  }, [activeNav, summaryMonth, summaryYear]);

  const chooseOcrPhoto = (file) => {
    setOcrFile(file || null);
    setOcrRows([]);
    setOcrError('');
    if (ocrPreview) URL.revokeObjectURL(ocrPreview);
    setOcrPreview(file ? URL.createObjectURL(file) : '');
  };

  const runOcr = async () => {
    if (!ocrFile) return notify('Choose a photo of your handwritten stock list first.');
    setOcrBusy(true); setOcrError('');
    try {
      const result = await uploadApi('/ocr/extract', ocrFile);
      const rows = (result.items || []).map((item, index) => {
        const code = item.catalog_code || item.part_number || '';
        const match = catalogue.find(p =>
          (code && (p.code || '').toLowerCase() === String(code).toLowerCase()) ||
          (item.normalized_name && p.name.toLowerCase() === String(item.normalized_name).toLowerCase())
        );
        return {
          key: `${Date.now()}-${index}`,
          name: item.normalized_name || item.name || item.raw_text || '',
          partNumber: item.manufacturer_part_number || item.part_number || '',
          quantity: String(item.quantity ?? 0),
          catalogCode: item.catalog_code || '',
          productId: match?._id || '',
          category: item.category || 'bolt',
          size: item.size || '',
          lengthMm: item.length_mm ?? '',
          confidence: item.confidence,
          status: item.verification_status || item.catalog_status || 'review',
          original: item.original_text || item.raw_text || '',
        };
      });
      if (!rows.length) throw new Error('No stock items were detected. Try a clearer photo.');
      setOcrRows(rows);
      notify(`Detected ${rows.length} stock entries. Review them before adding.`);
    } catch (err) { setOcrError(err.message); }
    finally { setOcrBusy(false); }
  };

  const updateOcrRow = (key, field, value) =>
    setOcrRows(prev => prev.map(row => row.key === key ? { ...row, [field]: value } : row));

  const saveOcrInventory = async () => {
    try {
      for (const row of ocrRows) {
        const qty = Number(row.quantity);
        if (!row.name.trim() || !Number.isInteger(qty) || qty < 0) {
          throw new Error('Check each detected product name and quantity before saving.');
        }
        let productId = row.productId;
        if (!productId) {
          const allowed = ['bolt','nut','screw','washer','bearing','belt'];
          const category = allowed.includes(String(row.category).toLowerCase()) ? String(row.category).toLowerCase() : 'bolt';
          const codeBase = (row.catalogCode || row.partNumber || row.name).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12) || 'OCRPART';
          const created = await api('/products', 'POST', {
            code: `OCR-${codeBase}-${Date.now().toString().slice(-5)}`,
            name: row.name.trim(), category, size: row.size || 'Unspecified',
            ...(row.lengthMm !== '' && { lengthMm: Number(row.lengthMm) }),
          });
          productId = created._id;
        }
        const matched = myItems.find(item => item.productId === productId);
        const itemCode = `AUTO-${String(productId).slice(-8).toUpperCase()}`;
        if (matched) {
          await api(`/inventory/${matched.id}`, 'PATCH', { listedQuantity: qty });
        } else {
          await api('/inventory', 'POST', {
            productId, itemCode: `${itemCode}-${Date.now().toString().slice(-4)}`,
            condition: 'new', listedQuantity: qty,
          });
        }
      }
      await loadData();
      setOcrRows([]);
      setOcrFile(null);
      if (ocrPreview) URL.revokeObjectURL(ocrPreview);
      setOcrPreview('');
      notify('Reviewed stock list added to your inventory.');
    } catch (err) { notify(err.message); }
  };

  const recordManualSale = async () => {
    if (!saleItemId || !saleQty || Number(saleQty) < 1 || !Number.isInteger(Number(saleQty)))
      return notify('Choose a stock item and enter a valid sold quantity.');
    try {
      await api('/sales', 'POST', { inventoryId: saleItemId, quantity: Number(saleQty) });
      setSaleQty('1');
      await loadData();
      await loadMonthlySummary();
      notify('Sale recorded and available stock reduced.');
    } catch (err) { notify(err.message); }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      loadData();
      setTick((t) => t + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // ask the browser for the person's location; fall back to the saved business address
  const askLocation = () => {
    const saved = user.location?.coordinates;
    const useSaved = () => {
      if (saved) {
        setUserLoc({ lat: saved[1], lng: saved[0] });
        setLocStatus('saved');
      } else {
        setLocStatus('denied');
      }
    };
    if (!navigator.geolocation) return useSaved();
    setLocStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setUserLoc({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocStatus('ok');
      },
      useSaved,
      { timeout: 10000 }
    );
  };

  // first time the search screen opens, ask for location
  useEffect(() => {
    if (!isRetailer && activeNav === 'search' && locStatus === 'idle') askLocation();
  }, [activeNav]);

  // search on the server whenever the words, category or location change
  useEffect(() => {
    if (isRetailer || activeNav !== 'search') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        if (selectedCategory !== 'All') params.set('category', SERVER_CATEGORY[selectedCategory] || 'none');
        if (userLoc) {
          params.set('lat', String(userLoc.lat));
          params.set('lng', String(userLoc.lng));
        }
        const res = await api(`/search?${params.toString()}`);
        if (cancelled) return;
        setSellers(res.results.map((i) => toCard(i, i.retailerId, user, i.distanceKm)));
        setClosestId(res.closestId);
      } catch (err) {
        if (!cancelled) notify(err.message);
      }
      if (!cancelled) setSearching(false);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeNav, searchQuery, selectedCategory, userLoc, tick]);

  const openProductDetail = (seller) => {
    setSelectedProductId(seller.id);
    setActiveNav('product_detail');
  };

  // runs a change on the server, then reloads; returns true on success
  const send = async (path, method, body, message) => {
    try {
      await api(path, method, body);
      await loadData();
      notify(message);
      return true;
    } catch (err) {
      notify(err.message);
      return false;
    }
  };

  const updateStockStatus = async (id, qty) => {
    const ok = await send(`/inventory/${id}/renew`, 'POST', { listedQuantity: qty }, 'Stock updated.');
    if (ok) setVerifyDraftQty((prev) => { const next = { ...prev }; delete next[id]; return next; });
  };

  const resetImage = (existing: string | null = null) => {
    setImageFile(null);
    setRemoveImage(false);
    setImagePreview(existing);
  };

  const MAX_PHOTO_MB = 3;
  const chooseImage = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      return notify('Photo must be a JPG, PNG or WebP image.');
    if (file.size > MAX_PHOTO_MB * 1024 * 1024)
      return notify(`Photo is too large. Max ${MAX_PHOTO_MB} MB.`);
    setImageFile(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(true); // on edit, tells the server to delete the saved photo
  };

  // inventory requests go as FormData so the photo can be sent with the text fields
  const toForm = (fields: Record<string, any>) => {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => form.append(k, String(v)));
    if (imageFile) form.append('image', imageFile);
    if (removeImage && !imageFile) form.append('removeImage', 'true');
    return form;
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const p = newProduct;
    if (!p.itemCode.trim() || p.listedQty === '') return notify('Enter your item ID and quantity.');
    const data = {
      itemCode: p.itemCode.trim(),
      condition: p.condition,
      ...(p.price !== '' && { price: Number(p.price) }),
    };
    let ok;
    if (editingProductId) {
      const old = myItems.find((i) => i.id === editingProductId);
      // only send quantity if it changed, because a new quantity restarts the stock timer
      if (old && Number(p.listedQty) !== old.listedQty) data.listedQuantity = Number(p.listedQty);
      ok = await send(`/inventory/${editingProductId}`, 'PATCH', toForm(data), 'Listing updated.');
    } else {
      let productId = p.productId;
      if (!productId) return notify('Choose a product.');
      if (productId === 'new') {
        try {
          const created = await api('/products', 'POST', {
            code: p.code.trim(), name: p.name.trim(), category: p.category, size: p.size.trim(),
            ...(p.lengthMm !== '' && { lengthMm: Number(p.lengthMm) }),
          });
          productId = created._id;
          setCatalogue((prev) => [...prev, created]);
          setNewProduct({ ...p, productId });
        } catch (err) {
          return notify(err.message);
        }
      }
      ok = await send('/inventory', 'POST', toForm({ ...data, productId, listedQuantity: Number(p.listedQty) }), 'Item listed.');
    }
    if (!ok) return;
    setEditingProductId(null);
    setNewProduct(EMPTY_ITEM);
    resetImage();
    setShowAddProductModal(false);
  };

  const deleteProduct = (id) => {
    if (window.confirm('Delete this listing?')) send(`/inventory/${id}`, 'DELETE', undefined, 'Listing removed.');
  };

  // ---- header menus -------------------------------------------------------
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  useEffect(() => {
    const close = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const initials = (user.name || 'U').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const renewCount = myItems.filter((i) => i.reminder).length;
  const goTo = (id) => { setActiveNav(id); setMobileMenuOpen(false); setUserMenuOpen(false); };

  const renderSellerCard = (seller, own = false) => {
    const isClosest = !own && seller.id === closestId;
    const dot = seller.stage === 'Latest' || seller.stage === 'Recent' ? 'var(--ok-ink)' : seller.stage === 'Unverified' ? 'var(--bad-ink)' : 'var(--warn-ink)';
    const specsLine = [
      seller.specs?.Size,
      seller.specs?.Length,
      seller.condition ? seller.condition.charAt(0).toUpperCase() + seller.condition.slice(1) : '',
      own ? `Item ID: ${seller.itemCode}` : '',
    ].filter(Boolean).join(' · ');
    return (
      <div key={seller.id} className="dp-card dp-card-hover flex flex-col overflow-hidden">
        <div className="dp-photo relative">
          <PartImage item={seller} className="h-40" />
          {isClosest && <span className="dp-pill dp-brand-bg absolute top-3 left-3 shadow">Closest</span>}
        </div>

        <div className="p-4 flex flex-col gap-3 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="dp-code mono truncate">{seller.partNumber || seller.itemCode}</span>
              <span className="text-[11px] dp-muted capitalize truncate">• {seller.brand}</span>
            </div>
            <StockBadge status={seller.status} stage={seller.stage} />
          </div>

          <div>
            <h3 className="text-[15px] leading-snug dp-ink">{seller.productName}</h3>
            <p className="text-xs dp-muted mt-0.5">{specsLine}</p>
          </div>

          <div className="border-t pt-3 flex items-center justify-between gap-2 text-xs dp-muted">
            <span className="flex items-center gap-1 min-w-0">
              <span className="dp-ink font-medium truncate">{seller.shopName}</span>
              {seller.distanceKm !== null && <span className="tabular-nums shrink-0">• {seller.distanceKm} km</span>}
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              <span className="dp-dot" style={{ background: dot }} />
              {(seller.lastVerified || '').replace('Updated ', '')}
            </span>
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="dp-display text-xl dp-ink tabular-nums" style={{ fontWeight: 700 }}>
              {seller.price ? `₹${seller.price.toLocaleString('en-IN')}` : <span className="text-sm dp-muted font-medium">On request</span>}
            </div>
            <div className="text-right text-xs leading-tight">
              <div className="dp-muted tabular-nums">{seller.listedQty} in stock</div>
              <div className={seller.confirmedQty === null ? 'dp-warn-text font-semibold' : 'dp-muted'}>
                {seller.confirmedQty === null ? 'Unverified' : `Confirmed: ${seller.confirmedQty}`}
              </div>
            </div>
          </div>

          {!own && (
            <div className="grid grid-cols-[1.4fr_1fr] gap-2 mt-auto">
              <button type="button" onClick={() => openProductDetail(seller)} className="dp-btn h-10 text-xs">
                <Bi en="View Details" hi="देखें" />
              </button>
              <a
                href={`tel:${(seller.phone || '').replace(/\s+/g, '')}`}
                className="dp-btn-ghost h-10 text-xs flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <Bi en="Call" hi="कॉल" />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  };

  // hero: headline, search bar with the category picker, category chips
  const goSearch = () => { setSearchFocused(false); setActiveNav('search'); };
  const renderHero = () => (
    <section className="text-center pt-4 sm:pt-8 space-y-6">
      <div className="space-y-2.5">
        <h1 className="text-[28px] sm:text-5xl leading-[1.1] dp-ink">Hyperlocal Spare Parts. Verified Locally.</h1>
        <p className="text-[13px] sm:text-sm dp-muted">Find genuine industrial parts from nearby suppliers — real stock, direct call.</p>
      </div>

      <div className="relative max-w-3xl mx-auto text-left" ref={searchBoxRef}>
        <div className="dp-search flex items-center gap-2 p-1.5 pl-3.5">
          <Search className="w-4 h-4 dp-muted shrink-0" />
          <input
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') goSearch(); }}
            placeholder="Search part name, code, or size (e.g., 6205 bearing, M8 bolt)…"
            className="flex-1 min-w-0 h-10 bg-transparent text-sm dp-ink outline-none placeholder:text-[color:var(--muted)] placeholder:opacity-70"
            style={{ background: 'transparent', border: 0 }}
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Category"
            className="dp-input hidden sm:block h-10 px-2.5 text-xs font-semibold dp-soft border-0"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <button type="button" onClick={goSearch} className="dp-btn h-10 px-4 sm:px-5 text-xs shrink-0">
            <Bi en="Search" hi="खोजें" />
          </button>
        </div>

        {searchFocused && (
          <div className="dp-menu absolute z-30 left-0 right-0 mt-2 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold dp-ink">Browse Categories</span>
              <button type="button" onClick={() => setSearchFocused(false)} className="text-xs flex items-center gap-1 dp-muted dp-hover-ink">
                Close <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CATEGORIES.map((c) => {
                const Icon = c.icon;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setSelectedCategory(c.name); setSearchFocused(false); setActiveNav('search'); }}
                    className="dp-btn-ghost !font-medium p-2.5 text-left flex items-center gap-2.5"
                  >
                    <span className="w-8 h-8 rounded-lg dp-brand-soft dp-brand-text flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-semibold truncate">{c.short}</span>
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t">
              <div className="text-[11px] font-semibold mb-2 dp-muted">Popular searches</div>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => { setSearchQuery(term); setSearchFocused(false); setActiveNav('search'); }}
                    className="dp-chip"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="dp-chip" aria-pressed={selectedCategory === 'All'} onClick={() => setSelectedCategory('All')}>All</button>
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          return (
            <button key={c.id} type="button" className="dp-chip" aria-pressed={selectedCategory === c.name} onClick={() => setSelectedCategory(c.name)}>
              <Icon className="w-3.5 h-3.5" /> {c.short}
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen flex flex-col dp-page dp-grid">
      {/* Top navigation */}
      <header className="dp-nav sticky top-0 z-40">
        <div className="mx-auto max-w-[1240px] h-14 px-4 sm:px-6 flex items-center gap-3 lg:gap-5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="lg:hidden w-9 h-9 dp-pillbtn justify-center"
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <DheelePurzeLogo />
          <span className="hidden lg:block h-5 border-l" />

          <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(item.id)}
                aria-current={activeNav === item.id || (activeNav === 'product_detail' && item.id === (isRetailer ? 'inventory' : 'search')) ? 'page' : undefined}
                className="dp-navlink"
              >
                {item.hi ? <Bi en={item.label} hi={item.hi} /> : item.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="dp-seg hidden md:inline-flex shrink-0 whitespace-nowrap" title="Your account type">
              <span aria-current={!isRetailer ? 'true' : undefined}><Bi en="Buyer" hi="खरीदार" /></span>
              <span aria-current={isRetailer ? 'true' : undefined}><Bi en="Seller" hi="विक्रेता" /></span>
            </div>

            <button
              type="button"
              onClick={!isRetailer ? askLocation : undefined}
              className={`hidden 2xl:flex dp-pillbtn h-9 px-3 max-w-[210px] shrink-0 ${isRetailer ? 'cursor-default' : 'hover:opacity-80'}`}
              title={isRetailer ? 'Your shop location' : 'Use my current location'}
            >
              <MapPin className="w-3.5 h-3.5 dp-brand-text shrink-0" />
              <span className="truncate">{user.address || (userLoc ? 'Using your location' : 'Location off')}</span>
            </button>

            <span className="hidden sm:block"><LangToggle /></span>
            <ThemeToggle />

            {isRetailer && (
              <button
                type="button"
                onClick={() => goTo('stock_verify')}
                className="relative w-9 h-9 dp-pillbtn justify-center hover:opacity-80"
                aria-label={renewCount ? `${renewCount} listings need renewing` : 'No reminders'}
                title={renewCount ? `${renewCount} listings need renewing` : 'No reminders'}
              >
                <Bell className="w-4 h-4" />
                {renewCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: 'var(--brand)' }} />}
              </button>
            )}

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="dp-pillbtn h-9 pl-1 pr-2 gap-1.5 hover:opacity-80"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
              >
                <span className="w-7 h-7 rounded-full dp-brand-bg flex items-center justify-center text-[10px] font-bold">{initials}</span>
                <ChevronDown className="w-3.5 h-3.5 dp-muted" />
              </button>
              {userMenuOpen && (
                <div className="dp-menu absolute right-0 mt-2 w-60 p-1.5 z-50" role="menu">
                  <div className="px-3 py-2.5 border-b mb-1">
                    <div className="text-sm font-semibold dp-ink truncate">{user.name}</div>
                    <div className="text-xs dp-muted truncate">{user.businessName || user.email}</div>
                  </div>
                  <button type="button" role="menuitem" onClick={() => goTo('profile')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium dp-ink hover:bg-[var(--surface-2)]">
                    <UserIcon className="w-4 h-4 dp-muted" /> Profile
                  </button>
                  <button type="button" role="menuitem" onClick={() => goTo('settings')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium dp-ink hover:bg-[var(--surface-2)]">
                    <Settings className="w-4 h-4 dp-muted" /> Settings
                  </button>
                  <button type="button" role="menuitem" onClick={onLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold dp-bad-text hover:bg-[var(--bad-bg)]">
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t px-4 py-3 space-y-1" style={{ background: 'var(--surface)' }}>
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left ${activeNav === item.id ? 'dp-brand-soft dp-ink font-semibold' : 'dp-muted'}`}
                >
                  <Icon className="w-4 h-4" />
                  {item.hi ? <Bi en={item.label} hi={item.hi} /> : item.label}
                </button>
              );
            })}
            <div className="pt-2 flex items-center justify-between sm:hidden">
              <span className="text-xs dp-muted">Language</span>
              <LangToggle />
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Toast */}
        {toast && (
          <div className="dp-toast fixed bottom-5 right-5 z-[60] text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg">
            {toast}
          </div>
        )}

        {/* Body */}
        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1240px] w-full mx-auto space-y-6">
          {/* RETAILER OVERVIEW */}
          {activeNav === 'overview' && isRetailer && (
            <div className="space-y-6">
              <section className="dp-card p-6 sm:p-8 space-y-3">
                <h1 className="text-2xl sm:text-3xl dp-ink">{user.businessName || user.name}</h1>
                <p className="text-sm dp-muted">Keep your stock confirmed so buyers see it as fresh.</p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductId(null);
                      setNewProduct(EMPTY_ITEM);
                      resetImage();
                      setActiveNav('inventory');
                      setShowAddProductModal(true);
                    }}
                    className="dp-btn h-10 px-5 text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> <Bi en="Add Product" hi="नया प्रोडक्ट" />
                  </button>
                  <button type="button" onClick={() => setActiveNav('stock_verify')} className="dp-btn-ghost h-10 px-5 text-xs flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> <Bi en="Confirm Stock" hi="स्टॉक की पुष्टि" />
                  </button>
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  ['Active listings', myItems.length],
                  ['Getting old or unverified', myItems.filter((i) => i.stage === 'Getting old' || i.stage === 'Unverified').length],
                  ['Needs renewing', renewCount],
                ].map(([label, value]) => (
                  <div key={label as string} className="dp-card p-5">
                    <div className="text-xs font-medium dp-muted">{label}</div>
                    <div className="dp-display text-3xl mt-1 tabular-nums dp-ink">{value}</div>
                  </div>
                ))}
              </section>

              {renewCount > 0 && (
                <section className="dp-card p-5 space-y-2">
                  <h2 className="text-sm dp-ink">Renew these</h2>
                  {myItems.filter((i) => i.reminder).map((i) => (
                    <div key={i.id} className="flex items-center justify-between text-xs gap-3">
                      <span className="dp-ink flex items-center gap-2.5 min-w-0">
                        <ItemThumb item={i} className="w-10 h-10" />
                        <span className="truncate">{i.productName} ({i.itemCode})</span>
                      </span>
                      <span className="font-semibold dp-warn-text text-right">{i.reminder}</span>
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}

          {/* BROWSE PARTS (buyers) */}
          {activeNav === 'search' && !isRetailer && (
            <section className="space-y-7">
              {renderHero()}

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
                  <h2 className="text-xl dp-ink">
                    <Bi en="Nearby Spare Parts" hi="नज़दीकी पुर्ज़े" />{' '}
                    <span className="text-xs font-normal dp-muted tabular-nums">({visibleResults.length})</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="dp-seg" role="group" aria-label="Stock filter">
                      <button type="button" aria-pressed={!verifiedOnly} onClick={() => setVerifiedOnly(false)}>All</button>
                      <button type="button" aria-pressed={verifiedOnly} onClick={() => setVerifiedOnly(true)}>
                        <Bi en="Verified Only" hi="पुष्टि" />
                      </button>
                    </div>
                    <button type="button" className="dp-chip" aria-pressed={sortBy === 'nearest'} onClick={() => setSortBy('nearest')}>
                      Closest
                    </button>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label="Sort results"
                      className="dp-input h-9 px-2.5 text-xs"
                    >
                      <option value="nearest">Nearest first</option>
                      <option value="price">Lowest price</option>
                      <option value="confirmed">Most stock</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs dp-muted">
                  <MapPin className="w-3.5 h-3.5" />
                  {locStatus === 'asking' && <span>Getting your location…</span>}
                  {locStatus === 'ok' && <span>Sorted by distance from your location.</span>}
                  {locStatus === 'saved' && <span>Location not shared. Using your saved address.</span>}
                  {locStatus === 'denied' && <span>Allow your location to see the closest shops.</span>}
                  {locStatus !== 'asking' && locStatus !== 'ok' && (
                    <button type="button" onClick={askLocation} className="font-semibold dp-link">Use my current location</button>
                  )}
                  {locStatus === 'ok' && (
                    <button type="button" onClick={askLocation} className="font-semibold dp-link">Update</button>
                  )}
                </div>

                {visibleResults.length === 0 ? (
                  <div className="dp-card p-10 text-center space-y-1">
                    <div className="font-bold dp-ink">{searching ? 'Searching…' : 'No retailer has listed this yet'}</div>
                    {!searching && <div className="text-xs dp-muted">Try another word, or check back later.</div>}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleResults.map((r) => renderSellerCard(r))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* PRODUCT DETAIL */}
          {activeNav === 'product_detail' && selectedProduct && (
            <section className="space-y-5">
              <button
                type="button"
                onClick={() => setActiveNav(isRetailer ? 'inventory' : 'search')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${mutedCls} hover:opacity-80`}
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <div className={`rounded-xl border p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 ${cardCls}`}>
                <div className="lg:col-span-2 space-y-4">
                  <div className="dp-photo !rounded-xl border"><PartImage item={selectedProduct} className="h-56 sm:h-64" /></div>
                  <div>
                    <span className="text-xs font-semibold dp-link">{selectedProduct.category}</span>
                    <h2 className={`text-2xl font-bold mt-1 ${headingCls}`}>{selectedProduct.productName}</h2>
                    <p className={`text-sm ${mutedCls}`}>
                      Part No: {selectedProduct.partNumber} • Item ID: {selectedProduct.itemCode} • Condition: {selectedProduct.condition}
                    </p>
                  </div>
                  <StockBadge status={selectedProduct.status} stage={selectedProduct.stage} />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      ...Object.entries(selectedProduct.specs || {}),
                      ['Quantity', selectedProduct.listedQty],
                      ['Price', selectedProduct.price !== null ? `₹${selectedProduct.price.toLocaleString('en-IN')}` : 'On request'],
                      ['Last confirmed', selectedProduct.lastVerified.replace('Updated ', '')],
                    ].map(([k, v]) => (
                      <div key={k} className={`rounded-xl border p-3 dp-bd dp-soft`}>
                        <div className={`text-[11px] ${mutedCls}`}>{k}</div>
                        <div className={`text-xs font-bold mt-0.5 ${headingCls}`}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`rounded-xl border p-5 space-y-4 dp-bd dp-soft`}>
                  <div className={`text-sm font-bold dp-ink`}>{selectedProduct.shopName}</div>
                  <div className={`text-xs flex items-start gap-1.5 ${mutedCls}`}>
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>
                      {selectedProduct.location}
                      {selectedProduct.distanceKm !== null && ` • ${selectedProduct.distanceKm} km from you`}
                    </span>
                  </div>
                  <div className={`grid grid-cols-1 gap-2 text-xs border-y py-3 ${borderCls}`}>
                    <div><span className={mutedCls}>Opening hours:</span> <strong className={headingCls}>{selectedProduct.hours}</strong></div>
                    <div><span className={mutedCls}>Phone:</span> <strong className={headingCls}>{selectedProduct.phone}</strong></div>
                  </div>
                  {!isRetailer && (
                    <div className="space-y-2">
                      <a
                        href={`tel:${selectedProduct.phone.replace(/\s+/g, '')}`}
                        className="w-full h-10 rounded-xl dp-btn text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5" /> <Bi en="Call" hi="कॉल" />
                      </a>
                      <a
                        href={`https://wa.me/${selectedProduct.whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full h-10 rounded-xl dp-ok-btn text-xs font-semibold flex items-center justify-center"
                      >
                        WhatsApp
                      </a>
                      {selectedProduct.lat !== null && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1${userLoc ? `&origin=${userLoc.lat},${userLoc.lng}` : ''}&destination=${selectedProduct.lat},${selectedProduct.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`w-full h-10 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${inputCls}`}
                        >
                          <MapPin className="w-3.5 h-3.5" /> <Bi en="Directions" hi="रास्ता" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* SELLER INVENTORY */}
          {activeNav === 'inventory' && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className={`text-xl font-bold ${headingCls}`}>
                  Inventory Management
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProductId(null);
                    setNewProduct(EMPTY_ITEM);
                    resetImage();
                    setShowAddProductModal(true);
                  }}
                  className="h-10 px-4 rounded-xl dp-btn text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> <Bi en="Add Product" hi="नया प्रोडक्ट" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myItems.map((s) => (
                  <div key={s.id} className="space-y-2">
                    {renderSellerCard(s, true)}
                    {s.reminder && <div className="text-xs font-semibold dp-warn-text px-1">{s.reminder}</div>}
                    <div className="flex gap-2 justify-end px-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProductId(s.id);
                          setNewProduct({
                            ...EMPTY_ITEM,
                            productId: s.productId,
                            itemCode: s.itemCode,
                            condition: s.condition,
                            listedQty: String(s.listedQty),
                            price: s.price !== null ? String(s.price) : '',
                          });
                          resetImage(s.imageUrl);
                          setShowAddProductModal(true);
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${inputCls}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" /> <Bi en="Edit" hi="एडिट" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(s.id)}
                        className="px-3 py-1.5 rounded-lg dp-bad-outline text-xs inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> <Bi en="Delete" hi="हटाएँ" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* PHOTO-BASED STOCK ENTRY */}
          {activeNav === 'stock_photo' && (
            <section className="space-y-5">
              <div>
                <h2 className={`text-xl font-bold ${headingCls}`}>Update Stock from a Photo</h2>
                <p className={`text-sm mt-1 ${mutedCls}`}>Photograph your handwritten stock register. AI reads the items and quantities; you review everything before inventory changes.</p>
              </div>
              <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
                <label className="block text-sm font-semibold">Choose or take a photo of your stock list</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
                  onChange={e => chooseOcrPhoto(e.target.files?.[0] || null)}
                  className={`w-full p-3 rounded-xl border text-sm ${inputCls}`} />
                {ocrPreview && <img src={ocrPreview} alt="Stock list preview" className="max-h-72 rounded-xl border sl-bd object-contain" />}
                <button type="button" onClick={runOcr} disabled={!ocrFile || ocrBusy}
                  className="h-11 px-5 rounded-xl dp-btn text-sm inline-flex items-center gap-2 disabled:opacity-50">
                  {ocrBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {ocrBusy ? 'Reading handwriting…' : 'Read Stock List with AI'}
                </button>
                {ocrError && <p className="text-sm text-red-400">{ocrError}</p>}
              </div>
              {ocrRows.length > 0 && (
                <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
                  <div>
                    <h3 className={`font-bold ${headingCls}`}>Review detected items</h3>
                    <p className={`text-xs mt-1 ${mutedCls}`}>AI suggestions are not saved until you confirm. Correct names and quantities below.</p>
                  </div>
                  {ocrRows.map((row, index) => (
                    <div key={row.key} className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl border sl-bd">
                      <div className="md:col-span-2 flex justify-between text-xs dp-brand-text font-semibold">
                        <span>Entry {index + 1} · {row.status}</span>
                        <span>{row.confidence != null ? `${row.confidence}% confidence` : 'Check details'}</span>
                      </div>
                      <label className={`text-xs ${mutedCls}`}>Part name
                        <input value={row.name} onChange={e => updateOcrRow(row.key,'name',e.target.value)} className={`mt-1 w-full h-10 px-3 rounded-lg border ${inputCls}`} />
                      </label>
                      <label className={`text-xs ${mutedCls}`}>Quantity
                        <input type="number" min="0" value={row.quantity} onChange={e => updateOcrRow(row.key,'quantity',e.target.value)} className={`mt-1 w-full h-10 px-3 rounded-lg border ${inputCls}`} />
                      </label>
                      <label className={`text-xs ${mutedCls}`}>Catalog match
                        <select value={row.productId} onChange={e => updateOcrRow(row.key,'productId',e.target.value)} className={`mt-1 w-full h-10 px-3 rounded-lg border ${inputCls}`}>
                          <option value="">Create as new catalogue item</option>
                          {catalogue.map(p => <option key={p._id} value={p._id}>{p.code} — {p.name}</option>)}
                        </select>
                      </label>
                      <label className={`text-xs ${mutedCls}`}>Part number (if read)
                        <input value={row.partNumber} onChange={e => updateOcrRow(row.key,'partNumber',e.target.value)} className={`mt-1 w-full h-10 px-3 rounded-lg border ${inputCls}`} />
                      </label>
                      <p className={`md:col-span-2 text-[11px] ${mutedCls}`}>Original handwriting: {row.original || 'Not available'}</p>
                    </div>
                  ))}
                  <button type="button" onClick={saveOcrInventory} className="h-11 px-5 rounded-xl dp-btn text-sm">Confirm and Update Inventory</button>
                </div>
              )}
            </section>
          )}

          {/* MONTHLY STOCK & SALES SUMMARY */}
          {activeNav === 'monthly_summary' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-xl font-bold ${headingCls}`}>Monthly Stock Summary</h2>
                  <p className={`text-sm mt-1 ${mutedCls}`}>Record sales manually and see which products move fastest.</p>
                </div>
                <div className="flex gap-2">
                  <select value={summaryMonth} onChange={e => setSummaryMonth(Number(e.target.value))} className={`h-10 px-3 rounded-xl border ${inputCls}`}>
                    {Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2000,i,1).toLocaleString('en',{month:'long'})}</option>)}
                  </select>
                  <input type="number" value={summaryYear} onChange={e => setSummaryYear(Number(e.target.value))} className={`w-24 h-10 px-3 rounded-xl border ${inputCls}`} />
                </div>
              </div>
              <div className={`rounded-2xl border p-5 space-y-3 ${cardCls}`}>
                <h3 className={`font-bold ${headingCls}`}>Record a sale manually</h3>
                <p className={`text-xs ${mutedCls}`}>Each sale reduces available stock and is included in the selected month's report based on the sale date.</p>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-2">
                  <select value={saleItemId} onChange={e => setSaleItemId(e.target.value)} className={`h-10 px-3 rounded-xl border ${inputCls}`}>
                    <option value="">Choose product</option>
                    {myItems.map(i => <option key={i.id} value={i.id}>{i.productName} · Available: {i.listedQty}</option>)}
                  </select>
                  <input type="number" min="1" value={saleQty} onChange={e => setSaleQty(e.target.value)} className={`h-10 px-3 rounded-xl border ${inputCls}`} />
                  <button type="button" onClick={recordManualSale} className="h-10 px-4 rounded-xl dp-btn text-xs">Record Sale</button>
                </div>
              </div>
              {summary && <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className={`rounded-2xl border p-5 ${cardCls}`}><p className={`text-xs ${mutedCls}`}>Units sold</p><p className="text-3xl font-bold dp-brand-text">{summary.totalUnitsSold}</p></div>
                  <div className={`rounded-2xl border p-5 ${cardCls}`}><p className={`text-xs ${mutedCls}`}>Products sold</p><p className={`text-3xl font-bold ${headingCls}`}>{summary.distinctProductsSold}</p></div>
                  <div className={`rounded-2xl border p-5 ${cardCls}`}><p className={`text-xs ${mutedCls}`}>Top-selling product</p><p className={`text-lg font-bold ${headingCls}`}>{summary.topSeller?.product || 'No sales yet'}</p><p className={`text-xs ${mutedCls}`}>{summary.topSeller ? `${summary.topSeller.unitsSold} units sold` : 'Record a sale to start tracking'}</p></div>
                </div>
                <div className={`rounded-2xl border p-5 ${cardCls}`}>
                  <h3 className={`font-bold mb-3 ${headingCls}`}>Sales by product</h3>
                  {summary.items.length ? <div className="space-y-3">
                    {summary.items.map(item => <div key={item.code} className="flex items-center justify-between gap-3 border-b sl-bd pb-2">
                      <div><p className={`text-sm font-semibold ${headingCls}`}>{item.product}</p><p className={`text-xs ${mutedCls}`}>{item.code} · {item.saleCount} sale records</p></div>
                      <span className="text-sm font-bold dp-brand-text">{item.unitsSold} units</span>
                    </div>)}
                  </div> : <p className={`text-sm ${mutedCls}`}>No sales recorded for this month yet.</p>}
                </div>
              </>}
            </section>
          )}

          {/* STOCK VERIFICATION */}
          {activeNav === 'stock_verify' && (
            <section className="space-y-4">
              <h2 className={`text-xl font-bold ${headingCls}`}>
                Stock Verification
              </h2>
              <div className="space-y-3">
                {myItems.map((s) => {
                  const draftVal = verifyDraftQty[s.id] ?? String(s.listedQty);
                  return (
                    <div key={s.id} className={`rounded-xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardCls}`}>
                      <div className="flex items-start gap-3">
                      <ItemThumb item={s} className="w-16 h-16" />
                      <div className="space-y-1">
                        <div className={`font-bold text-sm ${headingCls}`}>{s.productName}</div>
                        <div className={`text-xs ${mutedCls}`}>
                          Listed: {s.listedQty} • Confirmed: {s.confirmedQty === null ? 'Unverified' : s.confirmedQty} • {s.lastVerified}
                        </div>
                        <StockBadge status={s.status} stage={s.stage} />
                        {s.reminder && <div className="text-xs font-semibold dp-warn-text">{s.reminder}</div>}
                      </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={draftVal}
                          onChange={(e) => setVerifyDraftQty((prev) => ({ ...prev, [s.id]: e.target.value }))}
                          placeholder="Confirmed qty"
                          className={`w-28 h-9 px-3 rounded-xl border text-xs outline-none ${inputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const qty = Number(draftVal);
                            if (draftVal === '' || Number.isNaN(qty) || qty < 0) {
                              notify('Enter exact confirmed quantity first.');
                              return;
                            }
                            updateStockStatus(s.id, qty);
                          }}
                          className="h-9 px-3 rounded-xl dp-ok-btn text-xs font-semibold"
                        >
                          <Bi en="Still in stock" hi="पुष्टि करें" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStockStatus(s.id, 0)}
                          className="h-9 px-3 rounded-xl dp-bad-outline text-xs font-semibold"
                        >
                          <Bi en="Unavailable" hi="अनुपलब्ध" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* PROFILE */}
          {activeNav === 'profile' && (
            <section className="dp-card p-6 space-y-3 max-w-xl">
              <h2 className="text-xl font-bold dp-ink">
                Profile
              </h2>
              <div className="text-sm space-y-2 pt-2 border-t dp-bd">
                <div><span className="dp-muted">Name:</span> <strong>{user.name}</strong></div>
                <div><span className="dp-muted">Business:</span> <strong>{user.businessName}</strong></div>
                <div><span className="dp-muted">Email:</span> <strong>{user.email}</strong></div>
                <div><span className="dp-muted">Mobile:</span> <strong>{user.phone}</strong></div>
              </div>
            </section>
          )}

          {/* SETTINGS (Includes Order History, Help & Support, Delete Account) */}
          {activeNav === 'settings' && (
            <section className="space-y-5 max-w-2xl">
              <div className={`dp-card p-6 space-y-4`}>
                <h2 className={`text-xl font-bold tracking-[-0.02em] dp-ink`}>
                  Settings
                </h2>
                <label className={`flex items-center justify-between py-3 border-t text-sm cursor-pointer dp-bd dp-ink`}>
                  <span>Email notifications</span>
                  <input
                    type="checkbox"
                    checked={emailAlerts}
                    onChange={(e) => { setEmailAlerts(e.target.checked); notify('Preference saved.'); }}
                    className="w-4 h-4"
                  />
                </label>
              </div>

              <div className={`dp-card p-6 space-y-2`}>
                <div className={`flex items-center gap-2 font-semibold text-sm dp-ink`}>
                  <HelpCircle className="w-4 h-4 dp-link" />
                  Help &amp; Support
                </div>
                <p className={`text-xs dp-muted`}>Contact support: support@sparelink.in • +91 20 4000 1234</p>
              </div>

              <div className={`dp-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 !border-[color:var(--bad-ink)]/40 !bg-[color:var(--bad-bg)]`}>
                <div>
                  <div className={`font-semibold text-sm dp-bad-text`}>Delete Account</div>
                  <div className={`text-xs dp-bad-text opacity-80`}>Permanently remove your Dheele Purze account.</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="h-9 px-4 rounded-xl dp-bad-btn text-xs font-semibold flex items-center gap-1.5 self-start sm:self-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Account
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
      {/* Add / Edit Product Modal */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4">
          <form onSubmit={handleSaveProduct} className={`sl-sheet w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-6 space-y-3.5 dp-surface border dp-bd`}>
            <div className="flex items-center justify-between">
              <h3 className={`font-bold text-lg ${headingCls}`}>{editingProductId ? 'Edit Product' : 'Add Product'}</h3>
              <button type="button" onClick={() => { setShowAddProductModal(false); resetImage(); }}><X className="w-4 h-4" /></button>
            </div>
            {!editingProductId && (
              <label className={`block text-xs font-semibold space-y-1 ${headingCls}`}>
                <span>Product</span>
                <select
                  value={newProduct.productId}
                  onChange={(e) => setNewProduct({ ...newProduct, productId: e.target.value })}
                  className={`w-full h-11 px-3 rounded-xl border text-sm ${inputCls}`}
                >
                  <option value="">Choose a product</option>
                  {catalogue.map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.code})</option>
                  ))}
                  <option value="new">+ Not in the list, add it</option>
                </select>
              </label>
            )}
            {!editingProductId && newProduct.productId === 'new' && (
              <div className="grid grid-cols-2 gap-3">
                <AuthInput label="Product code" value={newProduct.code} onChange={(e) => setNewProduct({ ...newProduct, code: e.target.value })} />
                <AuthInput label="Product name" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
                <label className={`block text-xs font-semibold space-y-1 ${headingCls}`}>
                  <span>Category</span>
                  <select value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} className={`w-full h-11 px-3 rounded-xl border text-sm ${inputCls}`}>
                    {['bolt', 'nut', 'screw', 'washer', 'bearing', 'belt'].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <AuthInput label="Size" value={newProduct.size} onChange={(e) => setNewProduct({ ...newProduct, size: e.target.value })} />
                <AuthInput label="Length (mm, optional)" type="number" value={newProduct.lengthMm} onChange={(e) => setNewProduct({ ...newProduct, lengthMm: e.target.value })} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <AuthInput label="Your item ID" value={newProduct.itemCode} onChange={(e) => setNewProduct({ ...newProduct, itemCode: e.target.value })} />
              <label className={`block text-xs font-semibold space-y-1 ${headingCls}`}>
                <span>Condition</span>
                <select value={newProduct.condition} onChange={(e) => setNewProduct({ ...newProduct, condition: e.target.value })} className={`w-full h-11 px-3 rounded-xl border text-sm ${inputCls}`}>
                  {['new', 'used', 'refurbished', 'surplus'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <AuthInput label="Quantity" type="number" min="0" value={newProduct.listedQty} onChange={(e) => setNewProduct({ ...newProduct, listedQty: e.target.value })} />
              <AuthInput label="Price (₹)" type="number" min="0" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} />
            </div>
            <div className={`block text-xs font-semibold space-y-1 ${headingCls}`}>
              <span>Photo (optional)</span>
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="Item preview" className="w-full h-40 object-cover rounded-xl border dp-bd" />
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove photo"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className={`flex flex-col items-center justify-center gap-1.5 h-28 rounded-xl border border-dashed cursor-pointer text-xs font-medium ${inputCls}`}>
                  <ImagePlus className="w-5 h-5" />
                  Add a photo (JPG, PNG, WebP, max 3 MB)
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className="hidden" />
                </label>
              )}
              {imagePreview && (
                <label className="inline-block text-[11px] font-semibold dp-link cursor-pointer">
                  Change photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className="hidden" />
                </label>
              )}
            </div>
            <AuthButton type="submit">{editingProductId ? 'Update Product' : 'Save Product'}</AuthButton>
          </form>
        </div>
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4">
          <div className={`sl-sheet w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 space-y-4 dp-surface border dp-bd`}>
            <h3 className={`font-bold text-lg ${headingCls}`}>Delete Account?</h3>
            <p className={`text-sm ${mutedCls}`}>
              This will permanently remove your Dheele Purze account and business profile.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className={`flex-1 h-10 rounded-xl border text-xs font-semibold ${inputCls}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('sparelink_user_roles');
                    localStorage.removeItem('sparelink_email_alerts');
                    localStorage.removeItem('sparelink_urgent_alerts');
                  } catch {}
                  setShowDeleteModal(false);
                  onLogout();
                }}
                className="flex-1 h-10 rounded-xl dp-bad-btn text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 5. ROOT APP
// ==========================================
function AppRoutes() {
  const [view, setView] = useState('login'); // login | register | otp | roles | forgot | dashboard
  const [currentUser, setCurrentUser] = useState(null);

  const [signup, setSignup] = useState(null);
  const [signupError, setSignupError] = useState('');
  const [roleHint, setRoleHint] = useState('');
  const logout = () => {
    setToken('');
    setCurrentUser(null);
    setView('login');
  };

  useEffect(() => {
    setOnExpired(logout);
    document.title = 'Dheele Purze — Hyperlocal Spare-Parts Network';
  }, []);

  if (view === 'dashboard' && currentUser) {
    return (
      <AuthenticatedDashboard
        user={currentUser}
        onLogout={logout}
      />
    );
  }

  return (
    <AuthLayout maxWidth="max-w-[440px]">
      {view === 'login' && (
        <LoginForm
          onSuccess={(u) => {
            setCurrentUser(u);
            setView('dashboard');
          }}
          onRegister={(r) => { setRoleHint(r); setView('register'); }}
          onForgot={() => setView('forgot')}
        />
      )}
      {view === 'register' && (
        <RegisterForm
          defaultRole={roleHint}
          initial={signup}
          serverError={signupError}
          onNext={(data) => {
            setSignup(data);
            setSignupError('');
            setView('otp');
          }}
          onBack={() => setView('login')}
        />
      )}
      {view === 'otp' && (
        <OTPVerification
          onVerified={async () => {
            try {
              const { mobile, latitude, longitude, ...rest } = signup;
              const res = await api('/auth/signup', 'POST', {
                ...rest,
                phone: mobile,
                ...(latitude !== undefined && { latitude: Number(latitude), longitude: Number(longitude) }),
              });
              setToken(res.token);
              setSignup(null);
              setCurrentUser(res.user);
              setView('dashboard');
            } catch (err) {
              setSignupError(err.message);
              setView('register');
            }
          }}
          onBack={() => setView('register')}
        />
      )}
      {view === 'forgot' && (
        <OTPVerification
          title="Reset password"
          onVerified={() => setView('reset')}
          onBack={() => setView('login')}
        />
      )}
      {view === 'reset' && (
        <ResetPasswordForm
          onDone={() => setView('login')}
          onBack={() => setView('login')}
        />
      )}
    </AuthLayout>
  );
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
  );
  const [lang, setLang] = useState<Lang>(() => {
    try { return localStorage.getItem('dheele_lang') === 'hi' ? 'hi' : 'en'; } catch { return 'en'; }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0d0e10' : '#f3f2ed');
    try { localStorage.setItem('dheele_theme', theme); } catch {}
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('dheele_lang', lang); } catch {}
  }, [lang]);

  const themeValue = useMemo(() => ({ dark: theme === 'dark', toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }), [theme]);
  const langValue = useMemo(() => ({ lang, setLang }), [lang]);

  return (
    <ThemeCtx.Provider value={themeValue}>
      <LangCtx.Provider value={langValue}>
        <AppRoutes />
      </LangCtx.Provider>
    </ThemeCtx.Provider>
  );
}
