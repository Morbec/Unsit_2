import { useState, useMemo, useEffect } from "react";
import NudgeManager, { Exercise, playChime } from "@/components/NudgeManager";
import WorkoutTimer from "@/components/WorkoutTimer";
import ProgressCharts from "@/components/ProgressCharts";
import FitnessGoals from "@/components/FitnessGoals";
import Leaderboard from "@/components/Leaderboard";
import { supabase, Profile, UserStats, ActivityLog, FitnessGoal } from "@/lib/supabaseClient";
import { Award, Flame, LogOut, Sparkles } from "lucide-react";

export type ViewState = "dashboard" | "workout" | "progress" | "goals" | "leaderboard";

interface Props {
  profile: Profile | null;
  stats: UserStats | null;
  logs: ActivityLog[];
  goals: FitnessGoal[];
  isSessionActive: boolean;
  startSession: () => Promise<void>;
  stopSession: () => Promise<void>;
  completeExercise: (name: string, xp: number, duration: number) => Promise<void>;
  addGoal: (title: string, goalType: "breaks" | "xp" | "exercise", targetCount: number, deadline?: string) => Promise<void>;
  updateGoalProgress: (id: string, currentCount: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updatePersonality: (p: "savage" | "funny" | "calm") => Promise<void>;
  updateAlertThreshold: (mins: number) => Promise<void>;
  deleteActivityLog: (id: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const LEVEL_NAMES = [
  "Couch Potato 🥔",
  "Desk Zombie 🧟",
  "Chair Escapee 🏃",
  "Movement Rookie 💪",
  "Break Master 🏆",
  "Fitness Legend 🔥",
];

export function getLevelName(level: number): string {
  return LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)] || "Fitness Legend 🔥";
}

export function getXpNeededForLevel(level: number): number {
  return (level + 1) * 200;
}

const MOTIVATIONAL_QUOTES = [
  "The only bad workout is the one that didn't happen. Stand up!",
  "Small movements, big health impact. Take a stretch!",
  "Escape your chair, unlock your longevity. Stand up!",
  "A 30-second break clears the mind and revives the spine.",
  "Stiffness is the enemy of focus. Let's get moving!",
  "Level up your body, not just your computer characters.",
  "Your spine supports your dreams. Give it a break!",
  "Motion is lotion for your joints. Stretch out!",
];

export default function Dashboard({
  profile,
  stats,
  logs,
  goals,
  isSessionActive,
  startSession,
  stopSession,
  completeExercise,
  addGoal,
  updateGoalProgress,
  deleteGoal,
  updatePersonality,
  updateAlertThreshold,
  deleteActivityLog,
  onSignOut,
}: Props) {
  const [view, setView] = useState<ViewState>("dashboard");
  const [showNudge, setShowNudge] = useState(false);
  const [currentExercise, setCurrentExercise] = useState<Exercise | null>(null);
  const [snoozeUntil, setSnoozeUntil] = useState<number>(0);
  const [isAutoAlert, setIsAutoAlert] = useState<boolean>(false);
  
  // State to track if running in a standalone popup companion window
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if opened as popup standalone or matches popout name
    setIsStandalone(
      window.name === "unsitCompanion" ||
      window.innerWidth < 500 ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
    );
  }, []);

  const launchCompanionWindow = () => {
    window.open(
      window.location.href,
      "unsitCompanion",
      "width=430,height=750,resizable=no,scrollbars=no,status=no,location=no"
    );
  };
  
  // Pick random quote
  const activeQuote = useMemo(() => {
    return MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
  }, [view]);

  // Compute XP progress metrics
  const level = stats?.level ?? 1;
  const currentXp = stats?.xp ?? 0;
  const xpNeeded = getXpNeededForLevel(level);
  const xpPercent = Math.min(100, Math.round((currentXp / xpNeeded) * 100));

  // Sitting time digits
  const sittingMins = stats?.sitting_minutes ?? 0;
  const sittingHours = Math.floor(sittingMins / 60);
  const sittingMinsRemaining = sittingMins % 60;

  // Reset snooze settings if sitting minutes goes to 0 (workout completed)
  useEffect(() => {
    if (sittingMins === 0) {
      setSnoozeUntil(0);
      setIsAutoAlert(false);
    }
  }, [sittingMins]);

  // Auto nudge: trigger NudgeManager if sitting duration is high and user is in dashboard view and snooze period has passed
  useEffect(() => {
    if (!isSessionActive) return;

    const alertPeriod = profile?.alert_threshold ?? 50;
    const now = Date.now();
    if (
      sittingMins >= alertPeriod &&
      view === "dashboard" &&
      !showNudge &&
      !currentExercise &&
      now >= snoozeUntil
    ) {
      setIsAutoAlert(true);
      setShowNudge(true);
    }
  }, [sittingMins, view, showNudge, currentExercise, snoozeUntil, profile?.alert_threshold, isSessionActive]);

  const handleSkip = () => {
    if (isAutoAlert) {
      // Snooze for 5 minutes
      setSnoozeUntil(Date.now() + 5 * 60 * 1000);
    }
    setShowNudge(false);
  };

  const handleWorkoutComplete = async (xp: number) => {
    if (currentExercise) {
      await completeExercise(currentExercise.name, xp, currentExercise.duration);
      setCurrentExercise(null);
      setView("dashboard");
    }
  };

  if (view === "workout" && currentExercise) {
    return (
      <WorkoutTimer
        exercise={currentExercise}
        onComplete={handleWorkoutComplete}
        onBack={() => {
          setCurrentExercise(null);
          setView("dashboard");
        }}
      />
    );
  }

  if (view === "progress") {
    return (
      <ProgressCharts
        onBack={() => setView("dashboard")}
        xp={currentXp}
        level={level}
        totalBreaks={stats?.total_breaks ?? 0}
        streak={stats?.streak ?? 0}
        logs={logs}
        onDeleteLog={deleteActivityLog}
      />
    );
  }

  if (view === "goals") {
    return (
      <FitnessGoals
        goals={goals}
        onAdd={addGoal}
        onUpdate={updateGoalProgress}
        onDelete={deleteGoal}
        onBack={() => setView("dashboard")}
      />
    );
  }

  if (view === "leaderboard") {
    return (
      <Leaderboard
        onBack={() => setView("dashboard")}
        userXp={currentXp}
        userLevel={level}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full p-4 max-w-md mx-auto space-y-5 bg-cyber-dark z-10">
      
      {/* Standalone Popout Window Launch Banner (only shows if NOT in popup and running on wide screen) */}
      {!isStandalone && (
        <div className="glass-panel-cyan rounded-2xl p-3.5 border border-neon-cyan/20 flex items-center justify-between text-xs animate-fade-in relative z-20 select-none shadow-neon-cyan/10">
          <div className="flex items-center gap-2.5">
            <span className="text-xl animate-float">💻</span>
            <div>
              <p className="font-bold text-white font-heading">Desktop Companion Mode</p>
              <p className="text-[10px] text-gray-400 font-sans mt-0.5">Run UnSit in a sleek, compact window</p>
            </div>
          </div>
          <button
            onClick={launchCompanionWindow}
            type="button"
            className="px-3 py-1.5 rounded-xl gradient-bg-cyan text-[10px] font-heading font-extrabold uppercase tracking-wider text-white shadow-neon-cyan active:scale-95 transition-all"
          >
            Launch
          </button>
        </div>
      )}

      {/* Background blobs for premium glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-neon-cyan/5 blur-[70px] pointer-events-none z-0" />

      {/* Header Profile Dashboard */}
      <div className="flex items-center justify-between pt-2 relative z-10 select-none">
        <div className="flex items-center gap-3">
          <img
            src={profile?.avatar_url || `https://api.dicebear.com/7.x/pixel-art/svg?seed=champion`}
            alt="Profile Avatar"
            className="w-11 h-11 rounded-full border border-neon-cyan/40 bg-slate-900 shadow-neon-cyan animate-pulse"
          />
          <div>
            <h1 className="text-base font-bold font-heading text-white leading-tight">
              {profile?.display_name || "Champion"} ⚡
            </h1>
            <p className="text-[10px] font-sans font-semibold text-neon-cyan tracking-wider uppercase">
              {getLevelName(level)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Personality quick-toggle indicators */}
          <button
            onClick={() => setShowNudge(true)}
            title="Active Coach Settings"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 hover:text-white active:scale-95 transition-all text-sm"
          >
            {profile?.personality_mode === "savage" ? "😈" : profile?.personality_mode === "funny" ? "😂" : "🧘"}
          </button>

          <button
            onClick={onSignOut}
            title="Log out"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 border border-white/10 hover:bg-neon-coral/10 hover:border-neon-coral/30 hover:text-neon-coral text-gray-400 active:scale-95 transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dynamic Motivational Quote card */}
      <div className="glass-panel rounded-2xl p-4 border border-white/5 text-center relative overflow-hidden select-none">
        <div className="absolute top-0 right-0 p-1.5 opacity-25">
          <Sparkles className="w-4 h-4 text-neon-cyan animate-pulse" />
        </div>
        <p className="text-xs text-neon-cyan italic font-sans leading-relaxed">
          "{activeQuote}"
        </p>
      </div>

      {/* Stats Widgets Panel Grid (3 columns) */}
      <div className="grid grid-cols-3 gap-3 select-none">
        
        {/* Activity score widget */}
        <div className="glass-panel rounded-2xl p-3 text-center border border-white/5 relative overflow-hidden">
          <p className="text-xl font-bold font-heading text-neon-cyan leading-none">
            {stats?.activity_score ?? 50}
          </p>
          <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mt-1.5">
            Vitality
          </span>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-neon-cyan" style={{ width: `${stats?.activity_score ?? 50}%` }} />
        </div>

        {/* Sitting time widget */}
        <div className="glass-panel rounded-2xl p-3 text-center border border-white/5 relative overflow-hidden">
          {isSessionActive ? (
            <>
              <p className="text-xs font-bold font-heading text-neon-coral leading-none mt-1">
                {sittingHours > 0 ? `${sittingHours}h ` : ""}{sittingMinsRemaining}m
              </p>
              <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mt-2.5">
                Sitting
              </span>
              {/* warning caution pulsing if sitting exceeds 45 mins */}
              {sittingMins >= 45 && (
                <div className="absolute bottom-0 left-0 w-full h-1 bg-neon-coral animate-ping" />
              )}
            </>
          ) : (
            <>
              <p className="text-xs font-bold font-heading text-gray-500 leading-none mt-1">
                Off 💤
              </p>
              <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mt-2.5">
                Sitting
              </span>
            </>
          )}
        </div>

        {/* Streak widget */}
        <div className="glass-panel rounded-2xl p-3 text-center border border-white/5 relative overflow-hidden">
          <p className="text-xl font-bold font-heading text-neon-gold leading-none flex items-center justify-center">
            <Flame className="w-5 h-5 fill-neon-gold" />
            {stats?.streak ?? 0}
          </p>
          <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mt-1.5">
            Streak
          </span>
        </div>

      </div>

      {isSessionActive ? (
        <div className="space-y-3 w-full">
          {/* LOG ACTIVE BREAK */}
          <button
            onClick={() => {
              playChime();
              setIsAutoAlert(false);
              setShowNudge(true);
            }}
            className="w-full py-5 rounded-3xl font-heading font-extrabold text-lg tracking-wider text-white uppercase gradient-bg-cyan shadow-neon-cyan hover:opacity-90 active:scale-[0.98] transition-all select-none relative overflow-hidden cursor-pointer"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              LOG ACTIVE BREAK 💪
            </span>
          </button>

          {/* STOP WORK SESSION */}
          <button
            onClick={stopSession}
            type="button"
            className="w-full py-2.5 rounded-2xl border border-neon-coral/30 bg-neon-coral/5 hover:bg-neon-coral/10 transition-all text-[10px] font-heading font-extrabold uppercase tracking-wider text-neon-coral active:scale-[0.98] cursor-pointer"
          >
            Stop Work Session 💤
          </button>
        </div>
      ) : (
        /* START WORK SESSION */
        <button
          onClick={startSession}
          type="button"
          className="w-full py-5 rounded-3xl font-heading font-extrabold text-lg tracking-wider text-white uppercase bg-gradient-to-r from-neon-cyan to-neon-emerald shadow-neon-cyan hover:opacity-90 active:scale-[0.98] transition-all select-none relative overflow-hidden cursor-pointer"
        >
          <span className="relative z-10 flex items-center justify-center gap-2">
            START WORK SESSION 🚀
          </span>
        </button>
      )}

      {/* Gamified Level & XP Progress Panel */}
      <div className="glass-panel rounded-3xl p-5 border border-white/5 space-y-3 relative overflow-hidden">
        <div className="flex items-center justify-between text-xs select-none">
          <div className="flex items-center gap-1.5 text-gray-400 font-sans font-bold">
            <Award className="w-4 h-4 text-neon-cyan" />
            <span>LEVEL {level}</span>
          </div>
          <span className="text-[10px] text-gray-400 font-semibold font-sans">
            {currentXp} / {xpNeeded} Points ({xpPercent}%)
          </span>
        </div>

        {/* Outer Bar */}
        <div className="w-full h-3 rounded-full bg-slate-950/60 p-0.5 border border-white/5 overflow-hidden">
          {/* Glowing Fill Bar */}
          <div
            className="h-full rounded-full gradient-bg-cyan shadow-neon-cyan transition-all duration-700"
            style={{
              width: `${xpPercent}%`,
              filter: "drop-shadow(0 0 5px rgba(6, 182, 212, 0.6))",
            }}
          />
        </div>

        <p className="text-[10px] text-gray-500 text-center font-sans select-none">
          Complete stretches or activities to earn Unsit points and unlock active rank titles!
        </p>
      </div>

      {/* Bottom Nav Quick Icon Panels */}
      <div className="grid grid-cols-4 gap-2 pt-1 relative z-10 select-none">
        <button
          onClick={() => setView("progress")}
          className="glass-panel rounded-2xl py-3.5 px-2 text-center border border-white/5 hover:border-neon-cyan/40 hover:bg-neon-cyan/5 active:scale-95 transition-all"
        >
          <span className="text-xl block mb-1">📊</span>
          <span className="text-[10px] font-heading font-bold text-gray-300 block uppercase">
            Progress
          </span>
        </button>

        <button
          onClick={() => setView("goals")}
          className="glass-panel rounded-2xl py-3.5 px-2 text-center border border-white/5 hover:border-neon-cyan/40 hover:bg-neon-cyan/5 active:scale-95 transition-all"
        >
          <span className="text-xl block mb-1">🎯</span>
          <span className="text-[10px] font-heading font-bold text-gray-300 block uppercase">
            Goals
          </span>
        </button>

        <button
          onClick={() => setView("leaderboard")}
          className="glass-panel rounded-2xl py-3.5 px-2 text-center border border-white/5 hover:border-neon-cyan/40 hover:bg-neon-cyan/5 active:scale-95 transition-all"
        >
          <span className="text-xl block mb-1">🏆</span>
          <span className="text-[10px] font-heading font-bold text-gray-300 block uppercase">
            Ranks
          </span>
        </button>

        <button
          onClick={() => setShowNudge(true)}
          className="glass-panel rounded-2xl py-3.5 px-2 text-center border border-white/5 hover:border-neon-cyan/40 hover:bg-neon-cyan/5 active:scale-95 transition-all"
        >
          <span className="text-xl block mb-1">🎭</span>
          <span className="text-[10px] font-heading font-bold text-gray-300 block uppercase">
            Coaches
          </span>
        </button>
      </div>

      {/* Alert Overlay Modal Nudge */}
      <NudgeManager
        open={showNudge}
        isAutoAlert={isAutoAlert}
        personality={profile?.personality_mode || "funny"}
        sittingMinutes={sittingMins}
        alertThreshold={profile?.alert_threshold ?? 50}
        onDone={(ex: Exercise) => {
          setShowNudge(false);
          setCurrentExercise(ex);
          setView("workout");
        }}
        onSkip={handleSkip}
        onPersonalityChange={updatePersonality}
        onAlertThresholdChange={updateAlertThreshold}
      />

    </div>
  );
}
