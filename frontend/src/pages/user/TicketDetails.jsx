import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { ArrowLeft, Clock, MessageSquare, Send } from "lucide-react";
import {
  addTicketComment,
  getTicketActivities,
  getTicketById,
  getTicketComments,
} from "../../services/ticket.service";
import { PriorityBadge, StatusBadge } from "../../components/Badge";
import { CATEGORY_LABELS } from "../../utils/badges";
import { useAuth } from "../../context/AuthContext";

export default function TicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [tRes, cRes, aRes] = await Promise.all([
        getTicketById(id),
        getTicketComments(id),
        getTicketActivities(id),
      ]);
      setTicket(tRes.data.data.ticket);
      setComments(cRes.data.data.comments);
      setActivities(aRes.data.data.activities);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load ticket");
      navigate(user?.role === "admin" ? "/admin/tickets" : "/tickets");
    } finally {
      setLoading(false);
    }
  }, [id, navigate, user?.role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await addTicketComment(id, message.trim());
      setMessage("");
      toast.success("Reply added");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reply");
    } finally {
      setSending(false);
    }
  };

  if (loading || !ticket) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading ticket...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to={user?.role === "admin" ? "/admin/tickets" : "/tickets"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to tickets
        </Link>

        {user?.role !== "admin" && ticket.status === "open" && (
          <Link
            to={`/tickets/${ticket._id}/edit`}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit Ticket
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Ticket + Conversation */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                {ticket.ticketCode}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="text-xs text-slate-500">
                {CATEGORY_LABELS[ticket.category] || ticket.category}
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900 mt-2">{ticket.title}</h1>
            <p className="text-xs text-slate-400 mt-1">
              Created on {format(new Date(ticket.createdAt), "dd MMM yyyy, hh:mm a")} by{" "}
              <span className="text-slate-600 font-medium">{ticket.createdBy?.name}</span>
            </p>

            <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {ticket.description}
            </div>
          </div>

          {/* Comments */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              Conversation ({comments.length})
            </h2>

            <div className="space-y-4 mb-6">
              {comments.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No replies yet. Add a comment below.
                </p>
              ) : (
                comments.map((c) => {
                  const isAdminComment = c.userId?.role === "admin";
                  return (
                    <div
                      key={c._id}
                      className={`p-4 rounded-xl border ${
                        isAdminComment
                          ? "bg-indigo-50/50 border-indigo-100"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {c.userId?.name || "User"}
                          </span>
                          {isAdminComment && (
                            <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                              Support Admin
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-400">
                          {format(new Date(c.createdAt), "dd MMM, hh:mm a")}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {c.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendComment} className="space-y-3">
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a reply..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {sending ? "Sending..." : "Send Reply"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right col: Activity History */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs h-fit">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-indigo-600" />
            Activity History
          </h2>

          {activities.length === 0 ? (
            <p className="text-sm text-slate-400">No activity recorded yet.</p>
          ) : (
            <ol className="relative border-l border-slate-200 ml-2 space-y-5">
              {activities.map((act) => (
                <li key={act._id} className="ml-4">
                  <span className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-indigo-600 border-2 border-white" />
                  <p className="text-sm font-medium text-slate-800">{act.message}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {format(new Date(act.createdAt), "dd MMM, hh:mm a")} ·{" "}
                    {act.performedBy?.name || "System"}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
