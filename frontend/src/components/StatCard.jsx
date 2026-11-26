export const StatCard = ({ title, value, icon: Icon, accent = "indigo" }) => {
  const accents = {
    indigo: "bg-indigo-50 text-indigo-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      </div>
      {Icon && (
        <div className={`p-3 rounded-lg ${accents[accent] || accents.indigo}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
};
