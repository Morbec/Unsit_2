import { useState, useEffect } from "react";
import { ChevronLeft, Crown } from "lucide-react";
import { getLevelName } from "@/components/Dashboard";
import { supabase, isMock } from "@/lib/supabaseClient";

interface Props {
  onBack: () => void;
  userXp: number;
  userLevel: number;
}

interface Competitor {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  level: number;
  isUser?: boolean;
}

const SIMULATED_COMPETITORS: Competitor[] = [
  {
    id: "comp-1",
    name: "Desk Zombie Dave 🧟",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=dave",
    xp: 880,
    level: 4,
  },
  {
    id: "comp-2",
    name: "Sprint Queen Sally 🏃‍♀️",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=sally",
    xp: 450,
    level: 3,
  },
  {
    id: "comp-3",
    name: "Plank Master Pete 🤸‍♂️",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=pete",
    xp: 180,
    level: 2,
  },
  {
    id: "comp-4",
    name: "Glute Guard Gary 🛡️",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=gary",
    xp: 90,
    level: 2,
  },
  {
    id: "comp-5",
    name: "Sloth Wrestler Susan 🦥",
    avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=susan",
    xp: 200,
    level: 1,
  },
];

export default function Leaderboard({ onBack, userXp, userLevel }: Props) {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        if (isMock) {
          // Fallback to simulated competitors in mock mode
          const list = [
            ...SIMULATED_COMPETITORS,
            {
              id: "user",
              name: "You (Champion) ⚡",
              avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=champion",
              xp: userXp,
              level: userLevel,
              isUser: true,
            },
          ].sort((a, b) => {
            if (a.level !== b.level) return b.level - a.level;
            return b.xp - a.xp;
          });
          setCompetitors(list);
          return;
        }

        // Live Supabase Mode
        // 1. Fetch user session to identify current user
        const sessionRes = await supabase.auth.getSession();
        const currentUserId = sessionRes.data.session?.user?.id;

        // 2. Fetch stats sorted by level and points
        const { data: statsData, error: statsError } = await supabase
          .from("user_stats")
          .select("user_id, xp, level")
          .order("level", { ascending: false })
          .order("xp", { ascending: false })
          .limit(10);

        if (statsError) throw statsError;

        if (statsData) {
          const userIds = statsData.map((s) => s.user_id);

          // 3. Fetch corresponding profiles
          const { data: profilesData, error: profilesError } = await supabase
            .from("profiles")
            .select("user_id, display_name, avatar_url")
            .in("user_id", userIds);

          if (profilesError) throw profilesError;

          const profileMap = new Map(
            (profilesData || []).map((p) => [p.user_id, p])
          );

          // 4. Join and map
          const list: Competitor[] = statsData.map((row) => {
            const profile = profileMap.get(row.user_id);
            const isUser = row.user_id === currentUserId;
            
            return {
              id: row.user_id,
              name: isUser ? "You (Champion) ⚡" : (profile?.display_name || "Anonymous Champion"),
              avatar: profile?.avatar_url || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${row.user_id}`,
              xp: row.xp,
              level: row.level,
              isUser,
            };
          });

          // Sort final list just in case
          list.sort((a, b) => {
            if (a.level !== b.level) return b.level - a.level;
            return b.xp - a.xp;
          });

          setCompetitors(list);
        }
      } catch (err) {
        console.error("Error loading leaderboard:", err);
        // Fallback to simulated competitors if query fails
        const list = [
          ...SIMULATED_COMPETITORS,
          {
            id: "user",
            name: "You (Champion) ⚡",
            avatar: "https://api.dicebear.com/7.x/pixel-art/svg?seed=champion",
            xp: userXp,
            level: userLevel,
            isUser: true,
          },
        ].sort((a, b) => {
          if (a.level !== b.level) return b.level - a.level;
          return b.xp - a.xp;
        });
        setCompetitors(list);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [userXp, userLevel]);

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
          <h1 className="text-xl font-bold text-white font-heading">Leaderboard 🏆</h1>
          <p className="text-xs text-gray-400 font-sans">Compete against other desk escapers</p>
        </div>
      </div>

      {/* Podium Top 3 */}
      {!loading && competitors.length > 0 && (
        <div className="flex items-end justify-center gap-3 pt-4 pb-2 select-none animate-fade-in">
          
          {/* Rank 2 */}
          {competitors[1] && (
            <div className="flex flex-col items-center space-y-1.5 animate-slide-up" style={{ animationDelay: "0.1s" }}>
              <div className="relative">
                <img
                  src={competitors[1].avatar}
                  alt="Rank 2"
                  className="w-11 h-11 rounded-full bg-slate-900 border-2 border-[#a1a1aa] shadow-lg"
                />
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#a1a1aa] text-[9px] font-extrabold text-slate-950 font-sans">
                  2
                </span>
              </div>
              <div className="h-16 w-16 bg-[#a1a1aa]/10 border border-[#a1a1aa]/30 rounded-t-xl flex flex-col items-center justify-center text-center p-1.5">
                <span className="text-[9px] text-gray-400 font-bold truncate w-14">
                  {competitors[1].name.split(" ")[0]}
                </span>
                <span className="text-[10px] text-[#a1a1aa] font-bold font-heading mt-0.5">
                  LVL {competitors[1].level}
                </span>
              </div>
            </div>
          )}

          {/* Rank 1 */}
          {competitors[0] && (
            <div className="flex flex-col items-center space-y-1.5 relative z-10 animate-float">
              <div className="relative">
                <Crown className="w-5 h-5 absolute -top-4 left-1/2 -translate-x-1/2 text-neon-gold drop-shadow-[0_0_6px_rgba(245,158,11,0.6)] fill-neon-gold animate-bounce" />
                <img
                  src={competitors[0].avatar}
                  alt="Rank 1"
                  className="w-14 h-14 rounded-full bg-slate-900 border-2 border-neon-gold shadow-neon-gold"
                />
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-neon-gold text-[10px] font-extrabold text-slate-950 font-sans">
                  1
                </span>
              </div>
              <div className="h-20 w-16 bg-neon-gold/10 border border-neon-gold/30 rounded-t-xl flex flex-col items-center justify-center text-center p-1.5 shadow-neon-gold">
                <span className="text-[9px] text-gray-400 font-bold truncate w-14">
                  {competitors[0].name.split(" ")[0]}
                </span>
                <span className="text-[10px] text-neon-gold font-bold font-heading mt-0.5 animate-pulse">
                  LVL {competitors[0].level}
                </span>
              </div>
            </div>
          )}

          {/* Rank 3 */}
          {competitors[2] && (
            <div className="flex flex-col items-center space-y-1.5 animate-slide-up" style={{ animationDelay: "0.2s" }}>
              <div className="relative">
                <img
                  src={competitors[2].avatar}
                  alt="Rank 3"
                  className="w-11 h-11 rounded-full bg-slate-900 border-2 border-[#cd7f32] shadow-lg"
                />
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#cd7f32] text-[9px] font-extrabold text-slate-950 font-sans">
                  3
                </span>
              </div>
              <div className="h-12 w-16 bg-[#cd7f32]/10 border border-[#cd7f32]/30 rounded-t-xl flex flex-col items-center justify-center text-center p-1.5">
                <span className="text-[9px] text-gray-400 font-bold truncate w-14">
                  {competitors[2].name.split(" ")[0]}
                </span>
                <span className="text-[10px] text-[#cd7f32] font-bold font-heading mt-0.5">
                  LVL {competitors[2].level}
                </span>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Leaderboard Table List */}
      <div className="space-y-2.5">
        <div className="flex justify-between items-center text-[10px] font-heading font-bold text-gray-500 tracking-wider px-2">
          <span>RANK · COMPETITOR</span>
          <span>LEVEL & UNSIT POINTS</span>
        </div>

        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1 scroll-hide">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <div className="w-7 h-7 rounded-full border-2 border-neon-cyan/20 border-t-neon-cyan animate-spin" />
              <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest font-sans">Fetching Ranks...</p>
            </div>
          ) : competitors.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-500 font-sans">
              No ranks available.
            </div>
          ) : (
            competitors.map((comp, idx) => {
              const rankLabel = idx + 1;

              return (
                <div
                  key={comp.id}
                  className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    comp.isUser
                      ? "glass-panel-cyan border-neon-cyan/40 bg-neon-cyan/[0.02]"
                      : "glass-panel border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Rank Badge */}
                    <span
                      className={`w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold font-sans ${
                        idx === 0
                          ? "bg-neon-gold text-slate-950"
                          : idx === 1
                          ? "bg-[#a1a1aa] text-slate-950"
                          : idx === 2
                          ? "bg-[#cd7f32] text-slate-950"
                          : "bg-white/5 text-gray-500"
                      }`}
                    >
                      {rankLabel}
                    </span>

                    {/* Avatar */}
                    <img
                      src={comp.avatar}
                      alt={comp.name}
                      className={`w-9 h-9 rounded-full bg-slate-950 border ${
                        comp.isUser ? "border-neon-cyan/40" : "border-white/10"
                      }`}
                    />

                    {/* Competitor Detail */}
                    <div className="min-w-0">
                      <h4 className={`text-xs font-bold font-heading truncate w-36 ${comp.isUser ? "text-neon-cyan" : "text-white"}`}>
                        {comp.name}
                      </h4>
                      <p className="text-[9px] text-gray-400 font-sans tracking-wide uppercase mt-0.5">
                        {getLevelName(comp.level)}
                      </p>
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <span className="text-xs font-heading font-extrabold text-white">
                      LVL {comp.level}
                    </span>
                    <p className="text-[9px] text-gray-500 font-sans mt-0.5">{comp.xp} UNSIT POINTS</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
}
