import { useMemo } from "react";
import { ActivityLog } from "@/lib/supabaseClient";
import { ChevronLeft, Flame, Dumbbell, History, Trash2 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";

interface Props {
  onBack: () => void;
  xp: number;
  level: number;
  totalBreaks: number;
  streak: number;
  logs: ActivityLog[];
  onDeleteLog: (id: string) => Promise<void>;
}

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ProgressCharts({ onBack, xp, level, totalBreaks, streak, logs, onDeleteLog }: Props) {
  
  // 1. Calculate daily XP gains for the last 7 calendar days to feed Recharts
  const chartData = useMemo(() => {
    const now = new Date();
    const data = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dayStr = date.toISOString().slice(0, 10);
      const dayLabel = date.toLocaleDateString("en-US", { weekday: "short" });
      
      const xpGained = logs
        .filter((l) => l.completed_at.slice(0, 10) === dayStr)
        .reduce((sum, l) => sum + l.xp_earned, 0);

      data.push({
        day: dayLabel,
        XP: xpGained,
        dateStr: dayStr,
      });
    }
    return data;
  }, [logs]);

  // 2. Custom Glassmorphic Tooltip for Recharts
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel p-2.5 rounded-xl border border-neon-cyan/20 text-left text-xs font-sans shadow-lg select-none">
          <p className="font-semibold text-gray-400 uppercase tracking-wider text-[9px]">
            {payload[0].payload.day} Activity
          </p>
          <p className="font-bold text-white mt-0.5 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-neon-cyan fill-neon-cyan" />
            <span>+{payload[0].value} Unsit points earned</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="relative min-h-screen w-full p-4 max-w-md mx-auto space-y-5 bg-cyber-dark z-10">
      
      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={onBack}
          className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white transition-all text-gray-400"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white font-heading">Progress History 📊</h1>
          <p className="text-xs text-gray-400 font-sans">Level {level} Champion · {xp} Unsit points accumulated</p>
        </div>
      </div>

      {/* Stats widget panel */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-panel rounded-2xl p-4 border border-white/5 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-neon-cyan/40" />
          <p className="text-2xl font-bold font-heading text-white">{totalBreaks}</p>
          <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mt-1">Total Breaks</p>
        </div>

        <div className="glass-panel rounded-2xl p-4 border border-white/5 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-neon-coral/40" />
          <p className="text-2xl font-bold font-heading text-neon-coral flex items-center justify-center gap-1">
            <Flame className="w-6 h-6 fill-neon-coral" />
            {streak}
          </p>
          <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mt-1">Day Streak</p>
        </div>
      </div>

      {/* Recharts Area Chart panel */}
      <div className="glass-panel rounded-2xl p-5 border border-white/5 space-y-3 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-heading font-bold text-gray-400 tracking-wider">
            WEEKLY UNSIT POINTS CURVE
          </h3>
          <span className="text-[9px] font-bold text-neon-cyan uppercase font-sans tracking-widest animate-pulse">
            live stats
          </span>
        </div>

        <div className="w-full h-[160px] text-xs -ml-6 pt-2 select-none">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="day"
                stroke="#475569"
                fontSize={9}
                tickLine={false}
                axisLine={false}
                dy={8}
              />
              <YAxis
                stroke="#475569"
                fontSize={9}
                tickLine={false}
                axisLine={false}
                dx={-4}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: "rgba(255, 255, 255, 0.05)" }} />
              <Area
                type="monotone"
                dataKey="XP"
                stroke="#06b6d4"
                strokeWidth={2.5}
                fill="url(#chartGlow)"
                dot={{ stroke: "#06b6d4", strokeWidth: 1, r: 3, fill: "#0b0f19" }}
                activeDot={{ stroke: "#10b981", strokeWidth: 2, r: 5, fill: "#0b0f19" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Week Day Streak visual map */}
      <div className="glass-panel rounded-2xl p-4 border border-white/5 space-y-3">
        <h3 className="text-xs font-heading font-bold text-gray-400 tracking-wider">
          STREAK PROGRESS
        </h3>

        <div className="grid grid-cols-7 gap-2">
          {WEEK_DAYS.map((day, i) => {
            const isCompleted = i < streak;

            return (
              <div
                key={day}
                className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
                  isCompleted
                    ? "bg-neon-emerald/10 border-neon-emerald/30 text-neon-emerald shadow-neon-emerald"
                    : "bg-white/[0.02] border-white/5 text-gray-600"
                }`}
              >
                <span className="text-[10px] font-heading font-extrabold uppercase select-none">
                  {day.charAt(0)}
                </span>
                {isCompleted && (
                  <span className="text-[7px] font-bold font-sans mt-0.5 animate-pulse">DONE</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity history list */}
      {logs.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 border border-white/5 space-y-3">
          <div className="flex items-center gap-2 border-b border-white/5 pb-2">
            <History className="w-4 h-4 text-neon-cyan" />
            <h3 className="text-xs font-heading font-bold text-gray-400 tracking-wider">
              RECENT BREAKS
            </h3>
          </div>

          <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scroll-hide">
            {logs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.01] border border-white/5 hover:border-white/10 transition-all text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="p-1.5 rounded-lg bg-neon-cyan/5 border border-neon-cyan/10 text-neon-cyan shrink-0">
                    <Dumbbell className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="font-bold text-white truncate">{log.exercise_name}</h5>
                    <p className="text-[9px] text-gray-500 font-sans mt-0.5">
                      {new Date(log.completed_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {new Date(log.completed_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-heading font-bold text-neon-cyan">+{log.xp_earned} pts</span>
                  <button
                    onClick={() => onDeleteLog(log.id)}
                    className="p-1 rounded text-gray-500 hover:text-neon-coral hover:bg-neon-coral/10 transition-all opacity-60 hover:opacity-100 cursor-pointer"
                    title="Delete workout entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}


