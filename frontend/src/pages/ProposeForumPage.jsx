import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import { communityService, getCurrentSession } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const NAME_MIN = 3;
const NAME_MAX = 150;
const DESC_MIN = 10;

const STATUS_STYLE = {
  Pending: 'bg-[#fdf3e1] text-[#b7791f]',
  Approved: 'bg-[#e6f5ee] text-[#16856b]',
  Rejected: 'bg-[#fde8e8] text-[#c04b4b]',
};

export default function ProposeForumPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCommId = Number(searchParams.get('comm_id'));
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const initialCommId =
    Number.isInteger(paramCommId) && paramCommId > 0
      ? paramCommId
      : Number(currentUser?.uni_id) || 1;

  const [requests, setRequests] = useState(() => uiStore.getForumRequests());
  const [communities, setCommunities] = useState([]);
  const [existingForums, setExistingForums] = useState([]);

  const [commId, setCommId] = useState(initialCommId);
  const [memberIds, setMemberIds] = useState(() => uiStore.getCommunityMemberIds(initialCommId));
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [forumName, setForumName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const syncSession = () => setCurrentUser(getCurrentSession());
    const syncStore = () => setRequests(uiStore.getForumRequests());
    window.addEventListener('sf_session_changed', syncSession);
    window.addEventListener('sf_ui_store_changed', syncStore);
    return () => {
      window.removeEventListener('sf_session_changed', syncSession);
      window.removeEventListener('sf_ui_store_changed', syncStore);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getAll()
      .then((rows) => {
        if (alive && Array.isArray(rows) && rows.length > 0) setCommunities(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    communityService
      .getForums(commId)
      .then((rows) => alive && setExistingForums(rows))
      .catch(() => alive && setExistingForums([]));
    return () => {
      alive = false;
    };
  }, [commId]);

  useEffect(() => {
    let alive = true;
    communityService
      .getMembers(commId)
      .then((rows) => {
        if (!alive) return;
        setMemberIds(rows.map((r) => Number(r.user_id ?? r.id)).filter(Boolean));
        setMembersLoaded(true);
      })
      .catch(() => {
        if (!alive) return;
        setMemberIds(uiStore.getCommunityMemberIds(commId));
        setMembersLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [commId]);

  const community = communities.find((c) => Number(c.comm_id) === commId);
  const communityName = community?.com_name || `Community #${commId}`;
  const isMember = Boolean(currentUser?.user_id) && memberIds.includes(Number(currentUser.user_id));

  const name = forumName.trim();
  const lower = name.toLowerCase();
  const duplicateForum = existingForums.some((f) => f.forum_name.toLowerCase() === lower);
  const duplicateRequest = requests.some(
    (r) =>
      Number(r.comm_id) === commId &&
      r.status === 'Pending' &&
      r.forum_name.toLowerCase() === lower
  );

  const myRequests = requests.filter(
    (r) => currentUser?.username && r.author_username === currentUser.username
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!isMember) {
      setError(`Bạn cần tham gia ${communityName} trước khi đề xuất diễn đàn mới.`);
      return;
    }
    if (name.length < NAME_MIN) {
      setError(`Forum name must be at least ${NAME_MIN} characters.`);
      return;
    }
    if (duplicateForum) {
      setError('This forum already exists in the selected community.');
      return;
    }
    if (duplicateRequest) {
      setError('A pending request with this forum name already exists.');
      return;
    }
    if (description.trim().length < DESC_MIN) {
      setError(`Description must be at least ${DESC_MIN} characters.`);
      return;
    }

    uiStore.addForumRequest({
      comm_id: commId,
      community_name: communityName,
      forum_name: name,
      description: description.trim(),
      proposed_by: 'student',
      author_user_id: currentUser?.user_id || null,
      author_username: currentUser?.username || 'khanh.tran',
    });
    setForumName('');
    setDescription('');
    setNotice('Forum proposal submitted for review.');
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3.5 py-2.5 text-[12px] text-[#182433] placeholder-[#667789] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9] transition';
  const labelClass = 'block text-[12px] font-bold text-[#182433] mb-2';

  return (
    <AppLayout activeNav="communities">
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          <div>
            <div className="text-[11px] text-[#667789] font-medium">
              <Link to={`/posts?comm_id=${commId}`} className="hover:text-[#2e6f9f]">
                {communityName}
              </Link>{' '}
              / <span className="text-[#667789]">Propose a forum</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#182433] tracking-tight mt-1">
              Propose a new forum
            </h1>
            <p className="text-[12px] text-[#667789] mt-1">
              Your request will be reviewed by a community administrator.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={`${card} p-6 mt-5 space-y-5`}>
            <div>
              <label htmlFor="pf-community" className={labelClass}>
                Community
              </label>
              <select
                id="pf-community"
                className={inputClass}
                value={commId}
                onChange={(e) => {
                  const nextId = Number(e.target.value);
                  setCommId(nextId);
                  setMembersLoaded(false);
                  setError('');
                  setSearchParams({ comm_id: String(nextId) }, { replace: true });
                }}
              >
                {communities.length === 0 && (
                  <>
                    <option value={1}>HCMUT Community</option>
                    <option value={2}>HUTECH Community</option>
                    <option value={3}>UIT Community</option>
                  </>
                )}
                {communities.map((c) => (
                  <option key={c.comm_id} value={c.comm_id}>
                    {c.com_name}
                  </option>
                ))}
              </select>
              {membersLoaded && !isMember && (
                <p className="text-[11px] text-[#c04b4b] mt-1.5">
                  Bạn chưa tham gia {communityName}. Hãy{' '}
                  <Link to={`/posts?comm_id=${commId}`} className="underline font-semibold">
                    tham gia cộng đồng này
                  </Link>{' '}
                  trước khi gửi đề xuất.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="pf-name" className={labelClass}>
                Forum name
              </label>
              <input
                id="pf-name"
                className={inputClass}
                value={forumName}
                maxLength={NAME_MAX}
                onChange={(e) => setForumName(e.target.value)}
                placeholder={`e.g. Study Group in ${communityName}`}
              />
            </div>

            <div>
              <label htmlFor="pf-desc" className={labelClass}>
                Description
              </label>
              <textarea
                id="pf-desc"
                rows={4}
                className={`${inputClass} resize-y leading-relaxed`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this forum for? Who should join?"
              />
            </div>

            <div className="bg-[#fdf3e1] rounded-[8px] px-4 py-3.5">
              <div className="text-[12px] font-bold text-[#b7791f]">Review process</div>
              <p className="text-[11px] text-[#182433] mt-0.5 leading-relaxed">
                Approved requests create the forum and assign you as a forum admin. Rejected
                requests cannot be edited or resubmitted; create a new request instead.
              </p>
            </div>

            {notice && (
              <div className="text-[12px] text-[#16856b] bg-[#e6f5ee] border border-[#b9e3d2] rounded-[8px] px-3.5 py-2.5">
                {notice}
              </div>
            )}
            <ErrorAlert error={error} onClose={() => setError('')} />

            <div className="flex justify-end items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="bg-white hover:bg-[#f5f8fb] border border-[#e1e8ef] text-[#182433] text-[12px] font-semibold px-5 py-2.5 rounded-[8px] min-w-[84px] inline-flex items-center justify-center text-center transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-6 py-2.5 rounded-[8px] min-w-[146px] inline-flex items-center justify-center text-center transition cursor-pointer"
              >
                Submit request
              </button>
            </div>
          </form>
        </div>

        <aside className="w-full xl:w-[250px] shrink-0 xl:sticky xl:top-[96px] xl:mt-[76px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-bold text-[#182433]">My requests</h3>
            {myRequests.length === 0 && (
              <p className="text-[12px] text-[#667789] mt-2">No requests submitted yet.</p>
            )}
            <div className="mt-3 divide-y divide-[#e1e8ef]">
              {myRequests.map((r, idx) => (
                <div key={r.id} className={idx === 0 ? 'pb-3.5' : 'pt-3.5 pb-1'}>
                  <span
                    className={`inline-block text-[11px] font-semibold px-3 py-0.5 rounded-full ${
                      STATUS_STYLE[r.status] || STATUS_STYLE.Pending
                    }`}
                  >
                    {r.status}
                  </span>
                  <div className="text-[12px] font-bold text-[#182433] mt-2">{r.forum_name}</div>
                  <div className="text-[11px] text-[#2e6f9f] font-medium mt-0.5">
                    {r.community_name || `Community #${r.comm_id}`}
                  </div>
                  {r.status === 'Rejected' ? (
                    <p className="text-[11px] text-[#c04b4b] mt-1 leading-snug">
                      Cannot edit or resubmit. Create a new request.
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#667789] mt-1">{r.submitted_at}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
