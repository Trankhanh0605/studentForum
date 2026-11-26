import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  UNIVERSITIES,
  matchesUniversityDomain,
  authService,
  setCurrentSession,
  extractApiError,
} from '../services/api';
import ErrorAlert from '../components/ErrorAlert';

// Mốc ngày sinh tối đa để đủ 18 tuổi tính đến 09/10/2026 theo RBNN 4
const MAX_STUDENT_DOB = '2008-10-09';

export default function RegisterPage() {
  const navigate = useNavigate();
  const alertAnchorRef = useRef(null);

  const [form, setForm] = useState({
    username: '',
    uni_id: 1,
    email: '',
    password: '',
    lname: '',
    mname: '',
    fname: '',
    date_of_birth: '2005-06-05',
    gender: 'M',
    program: 'Chính quy',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [bypassClientGuard, setBypassClientGuard] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const selectedUni =
    UNIVERSITIES.find((u) => Number(u.uni_id) === Number(form.uni_id)) || UNIVERSITIES[0];

  const hasEmailInput = form.email.trim().length > 0;
  const isDomainValid =
    hasEmailInput && matchesUniversityDomain(form.email, selectedUni.email_domain);
  const isAgeValid = Boolean(form.date_of_birth) && form.date_of_birth <= MAX_STUDENT_DOB;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const showError = (msg) => {
    setError(msg);
    requestAnimationFrame(() => {
      alertAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  // Kiểm tra RBNN 1 (email trường) & RBNN 4 (độ tuổi >= 18) trước khi gọi Transaction tạo AppUser + Student
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.username.trim() || !form.email.trim() || !form.password.trim()) {
      showError('Vui lòng nhập đầy đủ Username, Educational email và Password.');
      return;
    }
    if (!form.lname.trim() || !form.fname.trim() || !form.date_of_birth) {
      showError('Vui lòng nhập đầy đủ Họ (Last name), Tên (First name) và Ngày sinh (Date of birth).');
      return;
    }

    if (!bypassClientGuard) {
      if (form.password.length < 6) {
        showError('Mật khẩu phải có tối thiểu 6 ký tự.');
        return;
      }
      if (!isAgeValid) {
        showError(
          'Lỗi đăng ký: Sinh viên phải từ 18 tuổi trở lên tính đến ngày 09/10/2026 (RBNN 4)!'
        );
        return;
      }
      if (!isDomainValid) {
        showError(
          `Lỗi đăng ký: Email phải thuộc tên miền @${selectedUni.email_domain} của ${selectedUni.short_name} (RBNN 1)!`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        lname: form.lname.trim(),
        mname: form.mname.trim() || null,
        fname: form.fname.trim(),
        date_of_birth: form.date_of_birth,
        gender: form.gender,
        uni_id: Number(form.uni_id),
        program: form.program.trim() || 'Chính quy',
      };

      const res = await authService.register(payload);
      const created = res?.data || {};

      setCurrentSession({
        user_id: created.user_id,
        username: created.username || payload.username,
        email: payload.email,
        fname: payload.fname,
        lname: payload.lname,
        displayName: `${payload.lname} ${payload.fname}`.trim(),
        fullName: [payload.lname, payload.mname, payload.fname].filter(Boolean).join(' '),
        role: created.role || 'STUDENT',
        roles: ['STUDENT'],
        badge: 'Student',
        uni_id: payload.uni_id,
      });

      navigate('/posts');
    } catch (err) {
      showError(extractApiError(err, 'Không thể tạo tài khoản sinh viên.'));
    } finally {
      setSubmitting(false);
    }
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

        <div className="mt-8 lg:mt-10 grid lg:grid-cols-[1fr_475px] gap-12 lg:gap-16 items-start">
          <section className="pt-2 lg:pt-8">
            <h1 className="text-[34px] sm:text-[40px] leading-[1.15] font-extrabold text-[#182433] tracking-tight">
              Your campus. Your community.
            </h1>
            <p className="mt-3.5 text-[15px] text-[#667789] leading-relaxed max-w-[440px]">
              Join student communities across universities to ask, share, and learn together.
            </p>

            <div className="mt-9 space-y-5 max-w-[430px]">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-[10px] bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[13px] flex items-center justify-center shrink-0">
                  Q
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#182433]">Learn together</div>
                  <p className="text-[12px] text-[#667789] mt-0.5">
                    Ask questions and share experiences.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-[10px] bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[13px] flex items-center justify-center shrink-0">
                  C
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#182433]">Find your people</div>
                  <p className="text-[12px] text-[#667789] mt-0.5">
                    Join communities across universities.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-[10px] bg-[#eaf3f9] text-[#2e6f9f] font-bold text-[13px] flex items-center justify-center shrink-0">
                  N
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#182433]">Stay in the loop</div>
                  <p className="text-[12px] text-[#667789] mt-0.5">
                    Get notifications for relevant activity.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#e1e8ef] rounded-[20px] p-7 sm:p-9 shadow-[0_2px_12px_rgba(24,36,51,0.03)]">
            <h2 className="text-[22px] font-bold text-[#182433] tracking-tight">
              Create your student account
            </h2>
            <p className="mt-1 text-[12px] text-[#667789]">
              Use an approved institution email address.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
              <div>
                <label htmlFor="reg-username" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={form.username}
                  onChange={(e) => updateField('username', e.target.value)}
                  placeholder="e.g. khanh0605"
                  className={inputClass}
                  autoComplete="username"
                />
              </div>

              <div>
                <label htmlFor="reg-uni" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  University
                </label>
                <select
                  id="reg-uni"
                  value={form.uni_id}
                  onChange={(e) => updateField('uni_id', Number(e.target.value))}
                  className={inputClass}
                >
                  {UNIVERSITIES.map((u) => (
                    <option key={u.uni_id} value={u.uni_id}>
                      {u.short_name} — {u.uni_name} (@{u.email_domain})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  Educational email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder={`you@${selectedUni.email_domain}`}
                  className={inputClass}
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-[11px] font-bold text-[#182433] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="At least 8 characters"
                    className={`${inputClass} pr-9`}
                    autoComplete="new-password"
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

              <div className="pt-2 border-t border-[#e1e8ef]/80">
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="reg-lname" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Last name
                    </label>
                    <input
                      id="reg-lname"
                      type="text"
                      value={form.lname}
                      onChange={(e) => updateField('lname', e.target.value)}
                      placeholder="Phạm"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-mname" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Middle name
                    </label>
                    <input
                      id="reg-mname"
                      type="text"
                      value={form.mname}
                      onChange={(e) => updateField('mname', e.target.value)}
                      placeholder="Gia"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-fname" className="block text-[11px] font-bold text-[#182433] mb-1">
                      First name
                    </label>
                    <input
                      id="reg-fname"
                      type="text"
                      value={form.fname}
                      onChange={(e) => updateField('fname', e.target.value)}
                      placeholder="Huy"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5 mt-2.5">
                  <div>
                    <label htmlFor="reg-dob" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Date of birth
                    </label>
                    <input
                      id="reg-dob"
                      type="date"
                      value={form.date_of_birth}
                      onChange={(e) => updateField('date_of_birth', e.target.value)}
                      className={`${inputClass} ${!isAgeValid ? 'border-[#c04b4b]' : ''}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-gender" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Gender
                    </label>
                    <select
                      id="reg-gender"
                      value={form.gender}
                      onChange={(e) => updateField('gender', e.target.value)}
                      className={inputClass}
                    >
                      <option value="M">Male (M)</option>
                      <option value="F">Female (F)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-program" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Program
                    </label>
                    <select
                      id="reg-program"
                      value={form.program}
                      onChange={(e) => updateField('program', e.target.value)}
                      className={inputClass}
                    >
                      <option value="Chính quy">Chính quy</option>
                      <option value="Chất lượng cao">Chất lượng cao</option>
                      <option value="Tài năng">Tài năng</option>
                    </select>
                  </div>
                </div>

                {!isAgeValid && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#c04b4b]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Ngày sinh sau 09/10/2008 chưa đủ 18 tuổi (RBNN 4).
                  </p>
                )}
              </div>

              <div className="bg-[#eaf3f9] rounded-[10px] px-4 py-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[12px] font-bold text-[#2e6f9f]">
                    Approved domain check
                  </span>
                  {hasEmailInput && (
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        isDomainValid
                          ? 'bg-[#e6f5ee] text-[#16856b]'
                          : 'bg-[#fde8e8] text-[#c04b4b]'
                      }`}
                    >
                      {isDomainValid && <CheckCircle2 className="w-3 h-3" />}
                      {isDomainValid
                        ? `Matched @${selectedUni.email_domain}`
                        : `Requires @${selectedUni.email_domain}`}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#2e6f9f] mt-0.5">
                  We check your email domain against the university whitelist.
                </p>
              </div>

              <label className="flex items-start gap-2 text-[11px] text-[#667789] select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={bypassClientGuard}
                  onChange={(e) => setBypassClientGuard(e.target.checked)}
                  className="mt-0.5 rounded border-[#e1e8ef] text-[#4d8dba] focus:ring-0"
                />
                <span>
                  Bỏ kiểm tra sớm ở trình duyệt để test trực tiếp Trigger MySQL (chỉ bật khi đang
                  chạy Backend port 3001)
                </span>
              </label>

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
                  <span>{submitting ? 'Creating student account...' : 'Create account'}</span>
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
                  to="/login"
                  className="inline-block text-[12px] font-semibold text-[#2e6f9f] hover:underline"
                >
                  Already registered? Sign in
                </Link>
              </div>

              <div className="bg-[#f5f8fb] rounded-[10px] p-4">
                <div className="text-[12px] font-bold text-[#182433]">Next: verify your email</div>
                <p className="text-[11px] text-[#667789] mt-1">
                  We&apos;ll send a link. Your account activates after you click it.
                </p>
              </div>

              <p className="text-[11px] text-[#667789]">
                University domains are maintained by StudentForum administrators.
              </p>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
