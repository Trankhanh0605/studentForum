import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info, Send } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import ErrorAlert from '../components/ErrorAlert';
import { communityService, extractApiError, getCurrentSession } from '../services/api';
import { uiStore } from '../services/mockUiStore';

const NAME_MIN = 3;
const NAME_MAX = 150; // Forum.forum_name VARCHAR(150)
const DESC_MIN = 10;

const STATUS_STYLE = {
  Pending: 'bg-[#fff4df] text-[#b7791f]',
  Approved: 'bg-[#e6f5ee] text-[#16856b]',
  Rejected: 'bg-[#fde8e8] text-[#c04b4b]',
};

export default function ProposeForumPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(getCurrentSession());
  const [requests, setRequests] = useState(() => uiStore.getForumRequests());
  const [communities, setCommunities] = useState([]);
  const [existingForums, setExistingForums] = useState([]);

  const [commId, setCommId] = useState(1);
  const [forumName, setForumName] = useState('');
  const [description, setDescription] = useState('');
  const [touched, setTouched] = useState(false);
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
      .then((rows) => alive && setCommunities(rows))
      .catch((err) => alive && setError(extractApiError(err)));
    return () => {
      alive = false;
    };
  }, []);

  // Lấy forum hiện có để chặn đề xuất trùng tên (PK của Forum là (comm_id, forum_name))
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

  const community = communities.find((c) => Number(c.comm_id) === commId);
  const name = forumName.trim();
  const lower = name.toLowerCase();
  const duplicateForum = existingForums.some((f) => f.forum_name.toLowerCase() === lower);
  const duplicateRequest = requests.some(
    (r) => Number(r.comm_id) === commId && r.status === 'Pending' && r.forum_name.toLowerCase() === lower,
  );

  let nameError = '';
  if (name.length < NAME_MIN) nameError = `Tên diễn đàn phải có ít nhất ${NAME_MIN} ký tự.`;
  else if (name.length > NAME_MAX) nameError = `Tên diễn đàn tối đa ${NAME_MAX} ký tự.`;
  else if (duplicateForum) nameError = 'Diễn đàn này đã tồn tại trong cộng đồng.';
  else if (duplicateRequest) nameError = 'Đã có đề xuất đang chờ duyệt với tên này.';
  const descError = description.trim().length < DESC_MIN ? `Mô tả phải có ít nhất ${DESC_MIN} ký tự.` : '';

  const myRequests = requests.filter((r) => r.author_username === currentUser?.username);

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (nameError || descError) return;
    uiStore.addForumRequest({
      comm_id: commId,
      community_name: community?.com_name || `Community #${commId}`,
      forum_name: name,
      description: description.trim(),
      proposed_by: 'student',
      author_username: currentUser?.username,
    });
    setForumName('');
    setDescription('');
    setTouched(false);
    setNotice('Đã gửi đề xuất. Quản trị viên cộng đồng sẽ xem xét yêu cầu của bạn.');
  };

  const card = 'bg-white border border-[#e1e8ef] rounded-[12px]';
  const inputClass =
    'w-full bg-white border border-[#e1e8ef] rounded-[8px] px-3 py-2 text-[12px] text-[#182433] focus:outline-none focus:border-[#4d8dba] focus:ring-2 focus:ring-[#eaf3f9]';
  const labelClass = 'block text-[12px] font-semibold text-[#182433] mb-1.5';

  return (
    <AppLayout activeNav="communities">
      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <div className="text-[11px] text-[#667789]">
              <Link to="/posts" className="hover:text-[#2e6f9f]">Communities</Link> / <span className="text-[#182433] font-medium">Propose a forum</span>
            </div>
            <h1 className="text-[28px] font-bold text-[#182433] mt-1">Propose a new forum</h1>
            <p className="text-[12px] text-[#667789] mt-1">Suggest a space for a topic your community is missing.</p>
          </div>

          <form onSubmit={handleSubmit} className={`${card} p-6 space-y-4`}>
            <div>
              <label htmlFor="pf-community" className={labelClass}>Community</label>
              <select id="pf-community" className={inputClass} value={commId} onChange={(e) => setCommId(Number(e.target.value))}>
                {communities.length === 0 && <option value={commId}>Đang tải...</option>}
                {communities.map((c) => (
                  <option key={c.comm_id} value={c.comm_id}>{c.com_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-name" className={labelClass}>Forum name</label>
              <input
                id="pf-name"
                className={inputClass}
                value={forumName}
                maxLength={NAME_MAX}
                onChange={(e) => setForumName(e.target.value)}
                placeholder="e.g. Internship Roadmap"
              />
              <div className="flex justify-between mt-1 text-[11px]">
                <span className="text-[#c04b4b]">{touched || duplicateForum || duplicateRequest ? nameError : ''}</span>
                <span className="text-[#667789]">{name.length} / {NAME_MAX}</span>
              </div>
            </div>

            <div>
              <label htmlFor="pf-desc" className={labelClass}>Description</label>
              <textarea
                id="pf-desc"
                rows={5}
                className={`${inputClass} resize-y`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will members discuss here? Who is it for?"
              />
              {touched && descError && <p className="text-[11px] text-[#c04b4b] mt-1">{descError}</p>}
            </div>

            <div className="flex items-start gap-2.5 bg-[#fff4df] border border-[#f3d9a4] rounded-[8px] p-3.5">
              <Info className="w-4 h-4 text-[#b7791f] shrink-0 mt-0.5" />
              <div className="text-[12px] text-[#b7791f]">
                <span className="font-semibold block">Review process</span>
                A community admin reviews each request. Rejected requests cannot be edited or resubmitted.
              </div>
            </div>

            {notice && <div className="text-[12px] text-[#16856b] bg-[#e6f5ee] rounded-[8px] px-3 py-2">{notice}</div>}
            <ErrorAlert error={error} onClose={() => setError('')} />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="bg-white border border-[#e1e8ef] text-[#2e6f9f] text-[12px] font-semibold px-4 py-2 rounded-[8px] hover:bg-[#f5f8fb] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#4d8dba] hover:bg-[#3f79a2] text-white text-[12px] font-semibold px-4 py-2 rounded-[8px] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Submit request
              </button>
            </div>
          </form>
        </div>

        <aside className="hidden xl:block w-[300px] shrink-0 sticky top-[96px]">
          <div className={`${card} p-5`}>
            <h3 className="text-[14px] font-semibold text-[#182433]">My requests</h3>
            {myRequests.length === 0 && <p className="text-[12px] text-[#667789] mt-2">Bạn chưa gửi đề xuất nào.</p>}
            <ul className="mt-3 space-y-3">
              {myRequests.map((r) => (
                <li key={r.id} className="border border-[#e1e8ef] rounded-[8px] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[#182433]">{r.forum_name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${STATUS_STYLE[r.status] || STATUS_STYLE.Pending}`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#667789] mt-1">{r.community_name} · {r.submitted_at}</p>
                  {r.status === 'Rejected' && (
                    <p className="text-[11px] text-[#c04b4b] mt-1.5">Cannot edit or resubmit. Create a new request.</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}
