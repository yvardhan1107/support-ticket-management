import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, Clock, FolderKanban, Ticket } from "lucide-react";
import { getDashboardStats } from "../../services/admin.service";
import { StatCard } from "../../components/StatCard";

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#a855f7", "#10b981", "#64748b"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getDashboardStats();
        setStats(res.data.data);
      } catch {
        toast.error("Failed to load dashboard statistics");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading analytics...</div>;
  }

  const byStatus = stats?.byStatus || {};
  const pieData = [
    { name: "Open", value: byStatus.open || 0 },
    { name: "In Progress", value: byStatus.in_progress || 0 },
    { name: "Waiting", value: byStatus.waiting_for_user || 0 },
    { name: "Resolved", value: byStatus.resolved || 0 },
    { name: "Closed", value: byStatus.closed || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time overview of support ticket volume and resolution metrics
          </p>
        </div>
        <Link
          to="/admin/tickets"
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg self-start"
        >
          Manage All Tickets
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tickets"
          value={stats?.totalTickets ?? 0}
          icon={FolderKanban}
          accent="indigo"
        />
        <StatCard
          title="Open Tickets"
          value={byStatus.open ?? 0}
          icon={Ticket}
          accent="blue"
        />
        <StatCard
          title="In Progress"
          value={(byStatus.in_progress ?? 0) + (byStatus.waiting_for_user ?? 0)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Resolved"
          value={byStatus.resolved ?? 0}
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <h2 className="font-semibold text-slate-900 mb-4">Ticket Distribution</h2>
          {pieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No tickets yet
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
          <h2 className="font-semibold text-slate-900 mb-4">Weekly Ticket Activity</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.weeklyActivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="created" name="Created" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
