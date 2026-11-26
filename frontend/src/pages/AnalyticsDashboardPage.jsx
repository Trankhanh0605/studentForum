import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import {
  UNIVERSITIES,
  DEMO_USERS,
  getCurrentSession,
  extractApiError,
  communityService,
  statsService,
} from '../services/api';

const FALLBACK_COMMUNITIES = UNIVERSITIES.map((u) => ({
  comm_id: u.uni_id,
  com_name: `${u.short_name} Community`,
  uni_id: u.uni_id,
}));

const LEADERBOARD_PRESETS = [
  {
    id: 'hcmut-top',
    label: 'HCMUT (>=1 post, >=1 up)',
    params: { comm_id: 1, from_date: '', min_posts: 1, min_upvotes: 1 },
  },
  {
    id: 'hcmut-oct',
    label: 'HCMUT (From 2026-10-01, >=2 posts)',
    params: { comm_id: 1, from_date: '2026-10-01', min_posts: 2, min_upvotes: 0 },
  },
  {
    id: 'hutech-active',
    label: 'HUTECH (>=2 posts, >=2 up)',
    params: { comm_id: 2, from_date: '', min_posts: 2, min_upvotes: 2 },
  },
  {
    id: 'empty-having',
    label: 'High threshold (>=10, >=10)',
    params: { comm_id: 1, from_date: '', min_posts: 10, min_upvotes: 10 },
  },
];

function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AnalyticsDashboardPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [communities, setCommunities] = useState(FALLBACK_COMMUNITIES);

  // Tham số lọc cho sp_GetActiveAuthorsStats (WHERE trước gom nhóm + HAVING sau gom nhóm)
  const [filters, setFilters] = useState({
    comm_id: 1,
    from_date: '',
    min_posts: 1,
    min_upvotes: 1,
  });
  const [authors, setAuthors] = useState([]);
  const [loadingAuthors, setLoadingAuthors] = useState(true);
  const [authorsError, setAuthorsError] = useState(null);

  // Tham số cho hàm vô hướng fn_CalculateUserReputation
  const [repUserId, setRepUserId] = useState(currentUser?.user_id || 3);
  const [repResult, setRepResult] = useState(null);
  const [loadingRep, setLoadingRep] = useState(true);
  const [repError, setRepError] = useState(null);

  // Tham số cho hàm kiểm tra tư cách Mod fn_CheckStudentModerationEligibility (Cursor + SIGNAL 45000)
  const [modUserId, setModUserId] = useState(currentUser?.user_id || 3);
  const [modCommId, setModCommId] = useState(1);
  const [modResult, setModResult] = useState(null);
  const [loadingMod, setLoadingMod] = useState(true);
  const [modError, setModError] = useState(null);

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    window.addEventListener('sf_session_changed', syncSession);
    return () => window.removeEventListener('sf_session_changed', syncSession);
  }, []);

  useEffect(() => {
    let active = true;
    communityService
      .getAll()
      .then((rows) => {
        if (active && Array.isArray(rows) && rows.length > 0) {
          setCommunities(rows);
        }
      })
      .catch(() => {
        // Giữ danh sách community dự phòng để dropdown vẫn chọn được khi mất kết nối DB
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchTopAuthors = useCallback(
    async (overrideParams) => {
      const target = overrideParams || filters;
      const rawMinPosts = String(target.min_posts).trim();
      const rawMinUpvotes = String(target.min_upvotes).trim();
      const minPostsNum = Number(rawMinPosts);
      const minUpvotesNum = Number(rawMinUpvotes);

      if (
        rawMinPosts === '' ||
        rawMinUpvotes === '' ||
        !Number.isInteger(minPostsNum) ||
        minPostsNum < 0 ||
        !Number.isInteger(minUpvotesNum) ||
        minUpvotesNum < 0
      ) {
        setAuthorsError('Tham số HAVING (Min posts, Min upvotes) phải là số nguyên không âm.');
        return;
      }

      setLoadingAuthors(true);
      setAuthorsError(null);
      try {
        const fromDateParam = target.from_date ? `${target.from_date} 00:00:00` : undefined;
        const rows = await statsService.getTopAuthors({
          comm_id: Number(target.comm_id),
          from_date: fromDateParam,
          min_posts: minPostsNum,
          min_upvotes: minUpvotesNum,
        });
        setAuthors(rows);
      } catch (err) {
        setAuthors([]);
        setAuthorsError(extractApiError(err, 'Không thể tải bảng xếp hạng tác giả tích cực.'));
      } finally {
        setLoadingAuthors(false);
      }
    },
    [filters]
  );

  const fetchReputation = useCallback(async (targetUserId) => {
    const rawUid = String(targetUserId).trim();
    const uid = Number(rawUid);
    if (rawUid === '' || !Number.isInteger(uid) || uid <= 0) {
      setRepResult(null);
      setRepError('Mã người dùng (user_id) phải là số nguyên dương.');
      return;
    }

    setLoadingRep(true);
    setRepError(null);
    try {
      const data = await statsService.getUserReputation(uid);
      setRepResult(data);
    } catch (err) {
      setRepResult(null);
      setRepError(extractApiError(err, 'Không thể tính điểm uy tín người dùng.'));
    } finally {
      setLoadingRep(false);
    }
  }, []);

  const fetchModerationEligibility = useCallback(async (targetUserId, targetCommId) => {
    const rawUid = String(targetUserId).trim();
    const uid = Number(rawUid);
    const cid = Number(targetCommId);
    if (rawUid === '' || !Number.isInteger(uid) || uid <= 0 || !Number.isInteger(cid) || cid <= 0) {
      setModResult(null);
      setModError('Mã sinh viên và mã cộng đồng phải là số nguyên dương.');
      return;
    }

    setLoadingMod(true);
    setModError(null);
    try {
      const data = await statsService.checkModerationEligibility(uid, cid);
      setModResult(data);
    } catch (err) {
      setModResult(null);
      setModError(extractApiError(err, 'Không thể kiểm tra điều kiện làm quản trị diễn đàn.'));
    } finally {
      setLoadingMod(false);
    }
  }, []);

  // Nạp dữ liệu khởi tạo cho cả 3 khối thống kê Màn hình 3.3
  useEffect(() => {
    let alive = true;
    const initialUid = Number(getCurrentSession()?.user_id || 3);

    statsService
      .getTopAuthors({ comm_id: 1, min_posts: 1, min_upvotes: 1 })
      .then((rows) => {
        if (alive) setAuthors(rows);
      })
      .catch((err) => {
        if (alive) setAuthorsError(extractApiError(err, 'Không thể tải bảng xếp hạng tác giả tích cực.'));
      })
      .finally(() => {
        if (alive) setLoadingAuthors(false);
      });

    statsService
      .getUserReputation(initialUid)
      .then((data) => {
        if (alive) setRepResult(data);
      })
      .catch((err) => {
        if (alive) setRepError(extractApiError(err, 'Không thể tính điểm uy tín người dùng.'));
      })
      .finally(() => {
        if (alive) setLoadingRep(false);
      });

    statsService
      .checkModerationEligibility(initialUid, 1)
      .then((data) => {
        if (alive) setModResult(data);
      })
      .catch((err) => {
        if (alive) {
          setModError(extractApiError(err, 'Không thể kiểm tra điều kiện làm quản trị diễn đàn.'));
        }
      })
      .finally(() => {
        if (alive) setLoadingMod(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const handleApplyPreset = (presetParams) => {
    setFilters(presetParams);
    fetchTopAuthors(presetParams);
  };

  // Đẩy nhanh user_id từ bảng xếp hạng xuống 2 khối tra cứu UDF bên dưới
  const handleInspectAuthor = (userId, commId) => {
    setRepUserId(userId);
    setModUserId(userId);
    setModCommId(commId);
    fetchReputation(userId);
    fetchModerationEligibility(userId, commId);
  };

  const selectedCommName =
    communities.find((c) => Number(c.comm_id) === Number(filters.comm_id))?.com_name ||
    `Community #${filters.comm_id}`;

  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9] transition';

  return (
    <AppLayout sidebarMode="student" activeNav="activity">
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full space-y-5">
          <div>
            <div className="text-[11px] text-[#667789] font-medium">
              <Link to="/posts" className="hover:text-[#2e6f9f]">
                Home
              </Link>{' '}
              / <span>My activity</span> /{' '}
              <span className="text-[#182433]">Analytics &amp; Reputation</span>
            </div>
            <h1 className="mt-1.5 text-[28px] font-bold text-[#182433] tracking-tight">
              Analytics &amp; Student Reputation
            </h1>
            <p className="mt-1 text-[12px] text-[#667789]">
              Active author statistics, net vote reputation, and forum moderation eligibility
              powered by MySQL Stored Procedures &amp; Functions.
            </p>
          </div>

          {/* Khối 1: Bảng xếp hạng tác giả tích cực — CALL sp_GetActiveAuthorsStats */}
          <section className="bg-white border border-[#e1e8ef] rounded-[12px] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <BarChart3 className="w-4 h-4 text-[#2e6f9f]" />
                  <h2 className="text-[16px] font-bold text-[#182433]">
                    Active Authors Leaderboard
                  </h2>
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eaf3f9] text-[#2e6f9f]">
                    sp_GetActiveAuthorsStats
                  </span>
                </div>
                <p className="text-[12px] text-[#667789] mt-0.5">
                  Filters posts via WHERE before grouping, then filters aggregated author metrics
                  via GROUP BY &amp; HAVING.
                </p>
              </div>

              <button
                type="button"
                onClick={() => fetchTopAuthors()}
                disabled={loadingAuthors}
                className="inline-flex items-center justify-center gap-1.5 bg-[#f5f8fb] hover:bg-[#eaf3f9] border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-3.5 py-1.5 rounded-[8px] text-center transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAuthors ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2">
              {LEADERBOARD_PRESETS.map((p) => {
                const isCurrent =
                  Number(filters.comm_id) === p.params.comm_id &&
                  filters.from_date === p.params.from_date &&
                  Number(filters.min_posts) === p.params.min_posts &&
                  Number(filters.min_upvotes) === p.params.min_upvotes;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleApplyPreset(p.params)}
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full border inline-flex items-center justify-center text-center transition cursor-pointer ${
                      isCurrent
                        ? 'bg-[#eaf3f9] text-[#2e6f9f] border-[#4d8dba]'
                        : 'bg-[#f5f8fb] hover:bg-[#eaf3f9] text-[#2e6f9f] border-[#e1e8ef]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchTopAuthors();
              }}
              className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.55fr_1.15fr_0.85fr_0.95fr_auto] gap-3 items-end bg-[#f5f8fb] border border-[#e1e8ef] rounded-[10px] p-3.5"
            >
              <div>
                <label htmlFor="an-comm" className="block text-[11px] font-bold text-[#182433] mb-1">
                  Community (WHERE)
                </label>
                <select
                  id="an-comm"
                  value={filters.comm_id}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, comm_id: Number(e.target.value) }))
                  }
                  className={inputClass}
                >
                  {communities.map((c) => (
                    <option key={c.comm_id} value={c.comm_id}>
                      #{c.comm_id} · {c.com_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="an-date" className="block text-[11px] font-bold text-[#182433] mb-1">
                  From date (WHERE)
                </label>
                <input
                  id="an-date"
                  type="date"
                  value={filters.from_date}
                  onChange={(e) => setFilters((prev) => ({ ...prev, from_date: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="an-min-posts" className="block text-[11px] font-bold text-[#182433] mb-1">
                  Min posts (HAVING)
                </label>
                <input
                  id="an-min-posts"
                  type="number"
                  min="0"
                  step="1"
                  value={filters.min_posts}
                  onChange={(e) => setFilters((prev) => ({ ...prev, min_posts: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="an-min-upvotes" className="block text-[11px] font-bold text-[#182433] mb-1">
                  Min upvotes (HAVING)
                </label>
                <input
                  id="an-min-upvotes"
                  type="number"
                  min="0"
                  step="1"
                  value={filters.min_upvotes}
                  onChange={(e) => setFilters((prev) => ({ ...prev, min_upvotes: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loadingAuthors}
                className="w-full lg:w-auto bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold rounded-[8px] px-4 py-2 inline-flex items-center justify-center gap-2 text-center whitespace-nowrap transition cursor-pointer"
              >
                {loadingAuthors && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                <span>Run procedure</span>
              </button>
            </form>

            <ErrorAlert error={authorsError} onClose={() => setAuthorsError(null)} />

            <div className="mt-4 overflow-x-auto border border-[#e1e8ef] rounded-[10px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f5f8fb] border-b border-[#e1e8ef] text-[11px] font-bold text-[#667789] uppercase tracking-wider">
                    <th className="py-2.5 px-3.5">Rank</th>
                    <th className="py-2.5 px-3.5">Author</th>
                    <th className="py-2.5 px-3.5">University</th>
                    <th className="py-2.5 px-3.5 text-center">Posts</th>
                    <th className="py-2.5 px-3.5 text-center">Votes (+ / -)</th>
                    <th className="py-2.5 px-3.5">Last post</th>
                    <th className="py-2.5 px-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e8ef] text-[12px]">
                  {loadingAuthors ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#667789]">
                        <Loader2 className="w-5 h-5 animate-spin inline-block mr-2 text-[#4d8dba]" />
                        Executing sp_GetActiveAuthorsStats on {selectedCommName}...
                      </td>
                    </tr>
                  ) : authorsError ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#667789]">
                        Chưa thể hiển thị bảng xếp hạng. Hãy khởi động Backend API (port 3001) &amp;
                        MySQL rồi bấm <span className="font-semibold text-[#2e6f9f]">Refresh</span>.
                      </td>
                    </tr>
                  ) : authors.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#667789]">
                        No student authors satisfied HAVING (total_posts &gt;= {filters.min_posts}{' '}
                        AND total_upvotes &gt;= {filters.min_upvotes}) in {selectedCommName}.
                      </td>
                    </tr>
                  ) : (
                    authors.map((row, idx) => {
                      const rank = idx + 1;
                      const rankStyle =
                        rank === 1
                          ? 'bg-[#fff4df] text-[#b7791f]'
                          : rank === 2
                            ? 'bg-[#eaf3f9] text-[#2e6f9f]'
                            : rank === 3
                              ? 'bg-[#e6f5ee] text-[#16856b]'
                              : 'bg-[#f5f8fb] text-[#667789]';

                      return (
                        <tr key={row.user_id} className="hover:bg-[#f5f8fb]/70 transition">
                          <td className="py-3 px-3.5">
                            <span
                              className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${rankStyle}`}
                            >
                              #{rank}
                            </span>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-bold text-[#182433]">{row.fullname}</div>
                            <div className="text-[11px] text-[#667789]">
                              @{row.username} · ID #{row.user_id}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-[#182433] max-w-[200px] truncate">
                            {row.university}
                          </td>
                          <td className="py-3 px-3.5 text-center font-bold text-[#2e6f9f]">
                            {Number(row.total_posts ?? 0)}
                          </td>
                          <td className="py-3 px-3.5 text-center whitespace-nowrap">
                            <span className="inline-block bg-[#e6f5ee] text-[#16856b] font-semibold px-2 py-0.5 rounded-full text-[11px] mr-1">
                              +{Number(row.total_upvotes ?? 0)}
                            </span>
                            <span className="inline-block bg-[#fde8e8] text-[#c04b4b] font-semibold px-2 py-0.5 rounded-full text-[11px]">
                              -{Number(row.total_downvotes ?? 0)}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-[11px] text-[#667789] whitespace-nowrap">
                            {formatDateTime(row.last_post_time)}
                          </td>
                          <td className="py-3 px-3.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                handleInspectAuthor(Number(row.user_id), Number(filters.comm_id))
                              }
                              className="bg-white hover:bg-[#eaf3f9] border border-[#e1e8ef] text-[#2e6f9f] text-[11px] font-semibold px-3 py-1 rounded-[7px] inline-flex items-center justify-center text-center transition cursor-pointer"
                            >
                              Inspect UDFs
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Khối 2 & 3: Hai hàm SQL ở Mục 2.4 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Khối 2: fn_CalculateUserReputation */}
            <section className="bg-white border border-[#e1e8ef] rounded-[12px] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#2e6f9f]" />
                  <h2 className="text-[15px] font-bold text-[#182433]">
                    User Reputation Calculator
                  </h2>
                </div>
                <p className="text-[11px] text-[#667789] mt-0.5">
                  Calls{' '}
                  <code className="text-[#2e6f9f] font-semibold">fn_CalculateUserReputation</code>{' '}
                  across UNION of Post &amp; Comment votes (+1 upvote, -1 downvote).
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchReputation(repUserId);
                  }}
                  className="mt-4 space-y-3"
                >
                  <div>
                    <label htmlFor="rep-seed" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Quick select seed user
                    </label>
                    <select
                      id="rep-seed"
                      value={
                        DEMO_USERS.some((u) => Number(u.user_id) === Number(repUserId))
                          ? Number(repUserId)
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) {
                          const uid = Number(e.target.value);
                          setRepUserId(uid);
                          fetchReputation(uid);
                        }
                      }}
                      className={inputClass}
                    >
                      <option value="">-- Custom user_id --</option>
                      {DEMO_USERS.map((u) => (
                        <option key={u.user_id} value={u.user_id}>
                          #{u.user_id} {u.fullName} (@{u.username})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end gap-2.5">
                    <div className="flex-1">
                      <label htmlFor="rep-uid" className="block text-[11px] font-bold text-[#182433] mb-1">
                        User ID (test 1..13 or 999 for 404)
                      </label>
                      <input
                        id="rep-uid"
                        type="number"
                        min="1"
                        step="1"
                        value={repUserId}
                        onChange={(e) => setRepUserId(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loadingRep}
                      className="bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold rounded-[8px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-center transition cursor-pointer"
                    >
                      {loadingRep && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Calculate</span>
                    </button>
                  </div>
                </form>

                <ErrorAlert error={repError} onClose={() => setRepError(null)} />
              </div>

              {repResult && (
                <div className="mt-4 bg-[#f5f8fb] border border-[#e1e8ef] rounded-[12px] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#667789]">
                        AppUser #{repResult.user_id}
                      </div>
                      <div className="text-[15px] font-bold text-[#182433]">
                        @{repResult.username}
                      </div>
                    </div>

                    <div
                      className={`px-3.5 py-1.5 rounded-[10px] text-center ${
                        Number(repResult.reputation) >= 30
                          ? 'bg-[#e6f5ee] text-[#16856b]'
                          : Number(repResult.reputation) >= 0
                            ? 'bg-[#eaf3f9] text-[#2e6f9f]'
                            : 'bg-[#fde8e8] text-[#c04b4b]'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase">Reputation</div>
                      <div className="text-[20px] font-extrabold leading-tight">
                        {Number(repResult.reputation) > 0
                          ? `+${repResult.reputation}`
                          : repResult.reputation}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-[#667789] mb-1">
                      <span>Progress toward Moderator threshold (30 pts)</span>
                      <span className="font-semibold text-[#182433]">
                        {Math.max(0, Number(repResult.reputation))} / 30
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#e1e8ef] overflow-hidden">
                      <div
                        className="h-full bg-[#4d8dba] transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, (Number(repResult.reputation) / 30) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Khối 3: fn_CheckStudentModerationEligibility */}
            <section className="bg-white border border-[#e1e8ef] rounded-[12px] p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#16856b]" />
                  <h2 className="text-[15px] font-bold text-[#182433]">
                    Forum Moderator Eligibility
                  </h2>
                </div>
                <p className="text-[11px] text-[#667789] mt-0.5">
                  Calls{' '}
                  <code className="text-[#2e6f9f] font-semibold">
                    fn_CheckStudentModerationEligibility
                  </code>{' '}
                  (SQL Cursor over community posts + Reputation &gt;= 30).
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModUserId(3);
                      setModCommId(1);
                      fetchModerationEligibility(3, 1);
                    }}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#f5f8fb] hover:bg-[#eaf3f9] text-[#2e6f9f] border border-[#e1e8ef] inline-flex items-center justify-center text-center cursor-pointer"
                  >
                    #3 nam.le @ HCMUT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModUserId(5);
                      setModCommId(1);
                      fetchModerationEligibility(5, 1);
                    }}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#f5f8fb] hover:bg-[#eaf3f9] text-[#2e6f9f] border border-[#e1e8ef] inline-flex items-center justify-center text-center cursor-pointer"
                  >
                    #5 huy.pham @ HCMUT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModUserId(9);
                      setModCommId(1);
                      fetchModerationEligibility(9, 1);
                    }}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#f5f8fb] hover:bg-[#eaf3f9] text-[#2e6f9f] border border-[#e1e8ef] inline-flex items-center justify-center text-center cursor-pointer"
                  >
                    #9 duc.hoang (Non-member)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModUserId(11);
                      setModCommId(1);
                      fetchModerationEligibility(11, 1);
                    }}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#fde8e8] text-[#c04b4b] border border-[#f8b4b4] inline-flex items-center justify-center text-center cursor-pointer"
                  >
                    #11 ctsv.hcmut (SQLSTATE 45000)
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchModerationEligibility(modUserId, modCommId);
                  }}
                  className="mt-3.5 grid grid-cols-1 sm:grid-cols-[96px_1fr_auto] gap-2.5 items-end"
                >
                  <div>
                    <label htmlFor="mod-uid" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Student user_id
                    </label>
                    <input
                      id="mod-uid"
                      type="number"
                      min="1"
                      step="1"
                      value={modUserId}
                      onChange={(e) => setModUserId(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="mod-comm" className="block text-[11px] font-bold text-[#182433] mb-1">
                      Community
                    </label>
                    <select
                      id="mod-comm"
                      value={modCommId}
                      onChange={(e) => setModCommId(Number(e.target.value))}
                      className={inputClass}
                    >
                      {communities.map((c) => (
                        <option key={c.comm_id} value={c.comm_id}>
                          #{c.comm_id} · {c.com_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={loadingMod}
                    className="w-full sm:w-auto bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-60 text-white text-[12px] font-semibold rounded-[8px] px-4 py-2 inline-flex items-center justify-center gap-1.5 text-center whitespace-nowrap transition cursor-pointer"
                  >
                    {loadingMod && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
                    <span>Verify</span>
                  </button>
                </form>

                <ErrorAlert error={modError} onClose={() => setModError(null)} />
              </div>

              {modResult && (
                <div
                  className={`mt-4 rounded-[12px] border p-4 flex items-start gap-3 ${
                    modResult.eligible
                      ? 'bg-[#e6f5ee] border-[#a7e0c7] text-[#16856b]'
                      : 'bg-[#fff4df] border-[#f5d491] text-[#b7791f]'
                  }`}
                >
                  {modResult.eligible ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-[13px] font-bold">
                      {modResult.eligible
                        ? 'Eligible for Forum Moderator'
                        : 'Not Eligible for Forum Moderator'}
                    </div>
                    <p className="text-[12px] mt-0.5 leading-relaxed">{modResult.message}</p>
                    <div className="text-[11px] opacity-85 mt-1 font-medium">
                      Checked Student #{modResult.user_id} in Community #{modResult.comm_id}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Cột phải 280px đồng bộ chuẩn thiết kế Figma & trang PostManagementPage của Mai */}
        <aside className="w-full xl:w-[280px] shrink-0 space-y-4 xl:sticky xl:top-[96px]">
          <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-5">
            <h3 className="text-[14px] font-semibold text-[#182433]">Current session</h3>
            <p className="text-[12px] text-[#667789] mt-1">
              Signed in as{' '}
              <span className="font-semibold text-[#182433]">
                {currentUser?.displayName || currentUser?.username}
              </span>{' '}
              (#{currentUser?.user_id}).
            </p>
            <button
              type="button"
              onClick={() =>
                handleInspectAuthor(
                  Number(currentUser?.user_id || 2),
                  Number(currentUser?.uni_id || 1)
                )
              }
              className="mt-3 w-full bg-[#eaf3f9] hover:bg-[#dbeaf5] text-[#2e6f9f] text-[12px] font-semibold rounded-[8px] px-3.5 py-2 inline-flex items-center justify-center text-center transition cursor-pointer"
            >
              Inspect my own stats
            </button>
          </div>

          <div className="bg-[#eaf3f9] border border-[#d3e5f2] rounded-[12px] p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2e6f9f] uppercase tracking-wide">
              <Database className="w-3.5 h-3.5" /> Thủ tục 2.3 &amp; Hàm 2.4
            </div>
            <code className="block text-[11px] text-[#182433] break-words leading-relaxed">
              CALL sp_GetActiveAuthorsStats({filters.comm_id},{' '}
              {filters.from_date ? `'${filters.from_date} 00:00:00'` : 'NULL'},{' '}
              {filters.min_posts || 0}, {filters.min_upvotes || 0});
            </code>
            <code className="block text-[11px] text-[#182433] break-words leading-relaxed border-t border-[#d3e5f2] pt-2">
              SELECT fn_CalculateUserReputation({repUserId || 0});
            </code>
            <code className="block text-[11px] text-[#182433] break-words leading-relaxed border-t border-[#d3e5f2] pt-2">
              SELECT fn_CheckStudentModerationEligibility({modUserId || 0}, {modCommId});
            </code>
          </div>

          <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2e6f9f]" />
              <h3 className="text-[13px] font-semibold text-[#182433]">SQL Theory Notes</h3>
            </div>
            <div className="text-[11px] text-[#667789] space-y-2 leading-relaxed">
              <div>
                <span className="font-semibold text-[#182433]">WHERE vs HAVING:</span> WHERE filters
                Post tuples first; LEFT JOIN Votes + COALESCE preserves 0-upvote authors before
                HAVING filters groups.
              </div>
              <div>
                <span className="font-semibold text-[#182433]">UNION &amp; Cursor:</span> Reputation
                sums Votes across UNION of Post &amp; Comment; Eligibility iterates community posts
                via CURSOR + CONTINUE HANDLER + SIGNAL 45000.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/posts')}
            className="w-full bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold rounded-[8px] px-4 py-2.5 inline-flex items-center justify-center text-center transition cursor-pointer"
          >
            Back to communities
          </button>
        </aside>
      </div>
    </AppLayout>
  );
}
