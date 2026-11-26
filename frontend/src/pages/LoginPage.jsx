import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import {
  DEMO_USERS,
  authService,
  setCurrentSession,
  extractApiError,
} from '../services/api';
import ErrorAlert from '../components/ErrorAlert';

export default function LoginPage() {
  const navigate = useNavigate();
  const alertAnchorRef = useRef(null);

  const [email, setEmail] = useState(DEMO_USERS[0].email);
  const [password, setPassword] = useState(DEMO_USERS[0].password);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const showError = (msg) => {
    setError(msg);
    requestAnimationFrame(() => {
      alertAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleSelectSeedAccount = (user) => {
    setEmail(user.email);
    setPassword(user.password);
    setError(null);
  };

  // Xác thực băm mật khẩu SHA-256 trên AppUser và phân giải phân cấp vai trò Student / CommunityAdmin
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      showError('Vui lòng nhập đầy đủ Email trường và Mật khẩu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.login(email.trim().toLowerCase(), password);
      const data = res?.data || {};
      const matchedSeed = DEMO_USERS.find(
        (u) => Number(u.user_id) === Number(data.user_id) || u.username === data.username
      );

      const roles = Array.isArray(data.roles)
        ? data.roles
        : matchedSeed?.roles || [data.role || 'STUDENT'];
      const computedBadge =
        matchedSeed?.badge ||
        (roles.includes('STUDENT') && roles.includes('COMMUNITY_ADMIN')
          ? 'Student + Admin'
          : data.role === 'COMMUNITY_ADMIN'
            ? 'Community Admin'
            : 'Student');

      setCurrentSession({
        ...(matchedSeed || {}),
        ...data,
        email: email.trim().toLowerCase(),
        displayName:
          matchedSeed?.displayName ||
          `${data.lname || ''} ${data.fname || ''}`.trim() ||
          data.username,
        fullName:
          matchedSeed?.fullName ||
          `${data.lname || ''} ${data.fname || ''}`.trim() ||
          data.username,
        roles,
        badge: computedBadge,
      });

      navigate(
        data.role === 'COMMUNITY_ADMIN' && !roles.includes('STUDENT')
          ? '/admin/community'
          : '/posts'
      );
    } catch (err) {
      showError(extractApiError(err, 'Đăng nhập thất bại. Vui lòng kiểm tra thông tin xác thực.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickEnter = (user) => {
    setCurrentSession(user);
    navigate(
      user.role === 'COMMUNITY_ADMIN' && !user.roles?.includes('STUDENT')
        ? '/admin/community'
        : '/posts'
    );
  };

  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3.5 py-2.5 text-[12px] text-[#182433] placeholder-[#667789] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9] transition';

  return (
    <div className="min-h-screen bg-[#f5f8fb] text-[#182433]">
      <div className="max-w-[1160px] mx-auto px-6 py-8 lg:py-11">
        <Link to="/posts" className="inline-flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-[#4d8dba] flex items-center justify-center text-white font-bold text-[13px]">
            SF
          </div>
          <span className="font-bold text-[22px] text-[#182433] tracking-tight">StudentForum</span>
        </Link>

        <div className="mt-8 lg:mt-10 grid lg:grid-cols-[1fr_455px] gap-12 lg:gap-16 items-start">
          <section className="pt-2">
            <h1 className="text-[34px] sm:text-[40px] leading-[1.15] font-extrabold text-[#182433] tracking-tight">
              Welcome back to your campus.
            </h1>
            <p className="mt-3 text-[15px] text-[#667789] leading-relaxed max-w-[500px]">
              Sign in with your university credentials to participate in academic forums, review
              community proposals, or view reputation analytics.
            </p>

            <div className="mt-7 bg-white border border-[#e1e8ef] rounded-[16px] p-5 max-w-[545px]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#2e6f9f]" />
                  <h2 className="text-[13px] font-bold text-[#182433]">
                    Seed Accounts (Click to autofill credentials)
                  </h2>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#eaf3f9] text-[#2e6f9f]">
                  02_seed_data.sql
                </span>
              </div>

              <div className="space-y-1.5">
                {DEMO_USERS.map((u) => {
                  const selected = email.trim().toLowerCase() === u.email.toLowerCase();
                  return (
                    <div
                      key={u.user_id}
                      className={`flex items-center justify-between gap-3 rounded-[10px] border px-3 py-2 transition ${
                        selected
                          ? 'bg-[#eaf3f9]/70 border-[#4d8dba]'
                          : 'bg-[#f5f8fb]/60 border-[#e1e8ef] hover:bg-[#f5f8fb]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSeedAccount(u)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[12px] font-bold text-[#182433] truncate">
                            #{u.user_id} {u.fullName}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e6f5ee] text-[#16856b] shrink-0">
                            {u.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#2e6f9f] font-medium truncate">
                          {u.email} · pw: {u.password}
                        </div>
                        <div className="text-[10px] text-[#667789] truncate">{u.demoNote}</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickEnter(u)}
                        className="shrink-0 bg-white hover:bg-[#eaf3f9] border border-[#e1e8ef] text-[#2e6f9f] text-[11px] font-semibold px-3 py-1.5 rounded-[7px] inline-flex items-center justify-center text-center transition cursor-pointer"
                        title="Vào thẳng phiên mẫu ngay cả khi chưa bật Backend"
                      >
                        Quick enter
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#e1e8ef] rounded-[20px] p-7 sm:p-9 shadow-[0_2px_12px_rgba(24,36,51,0.03)]">
            <h2 className="text-[22px] font-bold text-[#182433] tracking-tight">
              Sign in to StudentForum
            </h2>
            <p className="mt-1 text-[12px] text-[#667789]">
              Authenticate against AppUser &amp; resolve Student / CommunityAdmin roles.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  Educational email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@hcmut.edu.vn"
                  className={inputClass}
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-9`}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667789] hover:text-[#182433] p-1 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="bg-[#eaf3f9] rounded-[10px] px-4 py-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#2e6f9f] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[12px] font-bold text-[#2e6f9f]">
                    SHA-256 &amp; Role Hierarchy (RBAC)
                  </div>
                  <p className="text-[11px] text-[#2e6f9f] mt-0.5">
                    Verifies password hash in AppUser, then queries Student and CommunityAdmin
                    specialization tables.
                  </p>
                </div>
              </div>

              <div ref={alertAnchorRef}>
                <ErrorAlert error={error} onClose={() => setError(null)} />
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold rounded-[8px] px-4 py-2.5 inline-flex items-center justify-center gap-2 text-center transition cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/posts?preview=1')}
                  className="w-full bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold rounded-[8px] px-4 py-2.5 inline-flex items-center justify-center text-center transition cursor-pointer"
                >
                  Preview community
                </button>
              </div>

              <div>
                <Link
                  to="/register"
                  className="inline-block text-[12px] font-semibold text-[#2e6f9f] hover:underline"
                >
                  New to StudentForum? Create your student account
                </Link>
              </div>

              <div className="bg-[#f5f8fb] rounded-[10px] p-4">
                <div className="text-[12px] font-bold text-[#182433]">
                  Switching roles during demo
                </div>
                <p className="text-[11px] text-[#667789] mt-1">
                  Use Quick enter on the left when testing UI without Backend, or Switch view in the
                  top bar after entering the app.
                </p>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
