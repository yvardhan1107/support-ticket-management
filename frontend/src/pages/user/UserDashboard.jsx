import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, Clock, FolderKanban, Plus, Ticket } from "lucide-react";
import { getMyTickets } from "../../services/ticket.service";
import { StatCard } from "../../components/StatCard";
import { PriorityBadge, StatusBadge } from "../../components/Badge";
import { CATEGORY_LABELS } from "../../utils/badges";

export default function UserDashboard() {
  const [data, setData] = useState({ tickets: [], summary: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getMyTickets({ limit: 5, page: 1 });
        setData(res.data.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const { summary = {}, tickets = [] } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your support requests and recent updates
          </p>
        </div>
        <Link
          to="/tickets/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          New Ticket
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tickets"
          value={summary.total ?? 0}
          icon={FolderKanban}
          accent="indigo"
        />
        <StatCard
          title="Open"
          value={summary.open ?? 0}
          icon={Ticket}
          accent="blue"
        />
        <StatCard
          title="In Progress"
          value={(summary.in_progress ?? 0) + (summary.waiting_for_user ?? 0)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Resolved"
          value={(summary.resolved ?? 0) + (summary.closed ?? 0)}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Tickets</h2>
          <Link
            to="/tickets"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">You haven&apos;t raised any tickets yet.</p>
            <Link
              to="/tickets/new"
              className="inline-block mt-3 text-sm font-medium text-indigo-600 hover:underline"
            >
              Create your first ticket
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/tickets/${ticket._id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400">
                      {ticket.ticketCode}
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs text-slate-500">
                      {CATEGORY_LABELS[ticket.category] || ticket.category}
                    </span>
                  </div>
                  <p className="font-medium text-slate-900 truncate mt-0.5">
                    {ticket.title}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <PriorityBadge priority={ticket.priority} />
                  <StatusBadge status={ticket.status} />
                  <span className="text-xs text-slate-400 hidden lg:inline">
                    {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
