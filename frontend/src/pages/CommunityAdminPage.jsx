import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import { DEMO_USERS, UNIVERSITIES, communityService, extractApiError } from '../services/api';
import { uiStore } from '../services/mockUiStore';

function statusBadgeStyle(status) {
  if (status === 'Approved') return 'bg-[#e6f5ee] text-[#16856b]';
  if (status === 'Rejected') return 'bg-[#fde8e8] text-[#c04b4b]';
  return 'bg-[#fff4df] text-[#b7791f]';
}

export default function CommunityAdminPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'requests';
  const noticeTimerRef = useRef(null);

  const [requests, setRequests] = useState(() => uiStore.getForumRequests());
  const [members, setMembers] = useState(() =>
    uiStore.getCommunityMemberIds(1).map((uid) => ({ user_id: uid }))
  );
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [dbForumKeys, setDbForumKeys] = useState(() => new Set());
  const [forumsChecked, setForumsChecked] = useState(false);

  // Đồng bộ danh sách đề xuất từ ProposeForumPage và danh sách thành viên qua sf_ui_store_changed
  useEffect(() => {
    const syncStore = () => {
      setRequests(uiStore.getForumRequests());
      setMembers(uiStore.getCommunityMemberIds(1).map((uid) => ({ user_id: uid })));
    };
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => {
      window.removeEventListener('sf_ui_store_changed', syncStore);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const commIds = Array.from(
      new Set(requests.map((r) => Number(r.comm_id) || 1).filter((id) => id > 0))
    );
    Promise.allSettled(
      commIds.map((cid) =>
        communityService.getForums(cid).then((rows) => ({ cid, rows }))
      )
    ).then((results) => {
      if (!alive) return;
      const keys = new Set();
      for (const res of results) {
        if (res.status === 'fulfilled' && Array.isArray(res.value.rows)) {
          const { cid, rows } = res.value;
          for (const f of rows) {
            if (f.forum_name) {
              keys.add(`${cid}::${String(f.forum_name).trim().toLowerCase()}`);
            }
          }
        }
      }
      setDbForumKeys(keys);
      setForumsChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [requests]);

  useEffect(() => {
    if (activeTab === 'members') {
      let alive = true;
      communityService
        .getMembers(1)
        .then((rows) => {
          if (alive && Array.isArray(rows) && rows.length > 0) {
            setMembers(rows);
          }
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }
  }, [activeTab]);

  const showNotice = (msg) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice(msg);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 4000);
  };

  // Duyệt / từ chối đề xuất tạo Forum; khi Approve thì ghi thật vào MySQL (DiscussionItem + Forum + Manage)
  const handleDecision = async (req, nextStatus) => {
    setError('');
    if (nextStatus === 'Rejected') {
      const updated = uiStore.updateForumRequestStatus(req.id, 'Rejected');
      setRequests(updated);
      showNotice(`Đã từ chối đề xuất "${req.forum_name}" (không thể chỉnh sửa hoặc gửi lại).`);
      return;
    }

    const cid = Number(req.comm_id) || 1;
    const key = `${cid}::${String(req.forum_name || '').trim().toLowerCase()}`;
    setBusyId(req.id);
    try {
      await communityService.createForum(cid, {
        forum_name: req.forum_name,
        description: req.description,
        proposer_user_id: req.author_user_id,
        proposer_username: req.author_username,
      });
      const updated = uiStore.updateForumRequestStatus(req.id, 'Approved', { syncedToDb: true });
      setRequests(updated);
      setDbForumKeys((prev) => new Set(prev).add(key));
      showNotice(`Đã phê duyệt và lưu diễn đàn "${req.forum_name}" vào MySQL.`);
    } catch (err) {
      if (err?.response?.status === 409) {
        const updated = uiStore.updateForumRequestStatus(req.id, 'Approved', { syncedToDb: true });
        setRequests(updated);
        setDbForumKeys((prev) => new Set(prev).add(key));
        showNotice(`Diễn đàn "${req.forum_name}" đã có trong MySQL — đã đồng bộ trạng thái.`);
      } else {
        setError(extractApiError(err, 'Không thể tạo diễn đàn mới trong MySQL.'));
      }
    } finally {
      setBusyId(null);
    }
  };

  const sidebarActiveKey =
    activeTab === 'members'
      ? 'community-members'
      : activeTab === 'settings'
        ? 'community-settings'
        : 'forum-requests';

  return (
    <AppLayout sidebarMode="community-admin" activeNav={sidebarActiveKey}>
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          <div className="text-[11px] text-[#667789] font-medium">
            <Link to="/admin/community" className="hover:text-[#2e6f9f]">
              Admin
            </Link>{' '}
            / <span>HCMUT Community</span> /{' '}
            <span className="text-[#182433]">
              {activeTab === 'members'
                ? 'Community members'
                : activeTab === 'settings'
                  ? 'Community settings'
                  : 'Forum requests'}
            </span>
          </div>

          {activeTab === 'requests' && (
            <>
              <h1 className="mt-1.5 text-[28px] font-bold text-[#182433] tracking-tight">
                Forum creation requests
              </h1>
              <p className="mt-1 text-[12px] text-[#667789]">
                Review proposals for the community you manage.
              </p>

              {notice && (
                <div className="mt-4 bg-[#e6f5ee] border border-[#b9e3d2] text-[#16856b] text-[12px] font-medium rounded-[8px] px-4 py-3">
                  {notice}
                </div>
              )}
              <div className="mt-4">
                <ErrorAlert error={error} onClose={() => setError('')} />
              </div>

              <div className="mt-5 space-y-4">
                {requests.map((req) => {
                  const isPending = req.status === 'Pending';
                  const cid = Number(req.comm_id) || 1;
                  const forumKey = `${cid}::${String(req.forum_name || '').trim().toLowerCase()}`;
                  const inDb = dbForumKeys.has(forumKey);
                  const needsSync = forumsChecked && req.status === 'Approved' && !inDb;
                  const isBusy = busyId === req.id;

                  return (
                    <article
                      key={req.id}
                      className="bg-white border border-[#e1e8ef] rounded-[12px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                    >
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-bold text-[#182433]">{req.forum_name}</h2>
                        <div className="mt-1 text-[11px] text-[#667789]">
                          Proposed by {req.proposed_by || 'student'}
                          {req.author_username ? ` (@${req.author_username})` : ''} ·{' '}
                          {req.community_name || 'HCMUT Community'}
                          {req.submitted_at ? ` · ${req.submitted_at}` : ''}
                        </div>
                        <p className="mt-2.5 text-[12px] text-[#667789] leading-relaxed">
                          {req.description}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-block px-3.5 py-1 rounded-full text-[11px] font-semibold ${statusBadgeStyle(
                              req.status
                            )}`}
                          >
                            {req.status}
                          </span>
                          {req.status === 'Approved' && inDb && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#eaf3f9] text-[#2e6f9f]">
                              Saved in MySQL
                            </span>
                          )}
                          {needsSync && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#fff4df] text-[#b7791f]">
                              Not in MySQL yet
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0">
                        <div className="flex items-center gap-2.5">
                          {needsSync && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDecision(req, 'Approved')}
                              className="bg-[#4d8dba] hover:bg-[#3f79a2] disabled:opacity-55 text-white text-[12px] font-semibold rounded-[8px] px-4 py-2.5 inline-flex items-center justify-center text-center transition cursor-pointer"
                            >
                              {isBusy ? 'Syncing...' : 'Sync to DB'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!isPending || isBusy}
                            onClick={() => handleDecision(req, 'Approved')}
                            className="bg-[#16856b] hover:bg-[#126e58] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[12px] font-semibold rounded-[8px] px-5 py-2.5 min-w-[104px] inline-flex items-center justify-center text-center transition cursor-pointer"
                          >
                            {isBusy && isPending ? 'Saving...' : 'Approve'}
                          </button>
                          <button
                            type="button"
                            disabled={!isPending || isBusy}
                            onClick={() => handleDecision(req, 'Rejected')}
                            className="bg-white hover:bg-[#fde8e8]/60 disabled:opacity-45 disabled:cursor-not-allowed border border-[#e1e8ef] text-[#c04b4b] text-[12px] font-semibold rounded-[8px] px-5 py-2.5 min-w-[96px] inline-flex items-center justify-center text-center transition cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                        <p className="mt-2 text-[10px] text-[#667789] text-center sm:text-left">
                          Rejected requests cannot be resubmitted.
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'members' && (
            <>
              <h1 className="mt-1.5 text-[28px] font-bold text-[#182433] tracking-tight">
                Community members
              </h1>
              <p className="mt-1 text-[12px] text-[#667789]">
                Students currently enrolled in HCMUT Community (MemberOf relation).
              </p>

              <div className="mt-5 bg-white border border-[#e1e8ef] rounded-[12px] divide-y divide-[#e1e8ef]">
                {members.map((m) => {
                  const uid = Number(m.user_id || m.id);
                  const seed = DEMO_USERS.find((u) => Number(u.user_id) === uid);
                  const uni = UNIVERSITIES.find(
                    (x) => Number(x.uni_id) === Number(m.uni_id || seed?.uni_id)
                  );
                  const fullLabel = seed
                    ? `${seed.fullName} (@${seed.username})`
                    : m.username
                      ? `${`${m.lname || ''} ${m.fname || ''}`.trim() || m.username} (@${m.username})`
                      : `Student #${uid}`;
                  return (
                    <div
                      key={uid}
                      className="px-5 py-4 flex items-center justify-between gap-4 text-[12px]"
                    >
                      <div>
                        <div className="font-bold text-[#182433]">{fullLabel}</div>
                        <div className="text-[11px] text-[#667789] mt-0.5">
                          {uni ? `${uni.short_name} — ${uni.uni_name}` : 'University member'}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#eaf3f9] text-[#2e6f9f]">
                        Active member
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'settings' && (
            <>
              <h1 className="mt-1.5 text-[28px] font-bold text-[#182433] tracking-tight">
                Community settings
              </h1>
              <p className="mt-1 text-[12px] text-[#667789]">
                Configuration for HCMUT Community (#1).
              </p>

              <div className="mt-5 bg-white border border-[#e1e8ef] rounded-[12px] p-6 space-y-4 text-[12px]">
                <div>
                  <div className="text-[11px] font-bold text-[#667789] uppercase">
                    Community name
                  </div>
                  <div className="mt-1 font-bold text-[14px] text-[#182433]">HCMUT Community</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#667789] uppercase">
                    Affiliated university
                  </div>
                  <div className="mt-1 text-[#182433]">
                    Trường Đại học Bách khoa - ĐHQG-HCM (@hcmut.edu.vn)
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#667789] uppercase">
                    Proposal policy
                  </div>
                  <div className="mt-1 text-[#667789]">
                    Approved forum proposals create a Forum under this Community and assign the
                    proposing student to Manage. Rejected requests cannot be edited or resubmitted.
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <aside className="w-full xl:w-[280px] shrink-0 space-y-4 xl:sticky xl:top-[96px]">
          <div className="bg-white border border-[#e1e8ef] rounded-[12px] p-5">
            <h2 className="text-[14px] font-semibold text-[#182433]">Your scope</h2>
            <p className="mt-2.5 text-[12px] text-[#667789] leading-relaxed">
              You manage HCMUT Community. Your university affiliation does not limit your assigned
              admin responsibilities.
            </p>
            <p className="mt-5 text-[11px] font-medium text-[#2e6f9f] leading-relaxed">
              Community admins may manage a community from another university.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin/forum')}
            className="w-full bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold rounded-[8px] px-4 py-2.5 inline-flex items-center justify-center text-center transition cursor-pointer"
          >
            Open moderation
          </button>
        </aside>
      </div>
    </AppLayout>
  );
}
