import { useEffect, useState, useCallback } from "react";
import { supabase, Profile, UserStats, ActivityLog, FitnessGoal } from "@/lib/supabaseClient";
import { useAuth } from "@/hooks/useAuth";

export function useUserData() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(() => {
    return localStorage.getItem("unsit_session_active") === "true";
  });
  const [sessionStartTime, setSessionStartTime] = useState(() => {
    return Number(localStorage.getItem("unsit_session_start_time") || "0");
  });
  const [lastBreakTime, setLastBreakTime] = useState<number>(() => {
    return Number(localStorage.getItem("unsit_last_break_time") || "0");
  });

  // Streamlined dynamic streak calculation
  const calculateStreak = useCallback((activityLogs: ActivityLog[]) => {
    if (activityLogs.length === 0) return 0;
    
    // Map dates to YYYY-MM-DD
    const days = new Set(activityLogs.map((l) => l.completed_at.slice(0, 10)));
    const sortedDays = Array.from(days).sort().reverse();
    
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    
    // If the last activity wasn't today or yesterday, streak is broken
    if (sortedDays[0] !== today && sortedDays[0] !== yesterday) return 0;
    
    let streak = 1;
    for (let i = 1; i < sortedDays.length; i++) {
      const prev = new Date(sortedDays[i - 1]);
      const curr = new Date(sortedDays[i]);
      const diff = (prev.getTime() - curr.getTime()) / 86400000;
      
      if (Math.round(diff) === 1) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }, []);

  // Sitting time calculation based on elapsed time since the last active break, gated by active session status
  const calculateSittingMinutes = useCallback((active: boolean, lastBreak: number) => {
    if (!active || lastBreak === 0) return 0;
    const diff = Math.floor((Date.now() - lastBreak) / 60000);
    return Math.max(0, diff);
  }, []);

  // Fetch all databases related to the active user
  const fetchData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const [profileRes, statsRes, logsRes, goalsRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).single(),
        supabase.from("user_stats").select("*").eq("user_id", user.id).single(),
        supabase
          .from("activity_logs")
          .select("*")
          .eq("user_id", user.id)
          .order("completed_at", { ascending: false })
          .limit(50),
        supabase
          .from("fitness_goals")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (profileRes.data) setProfile(profileRes.data as Profile);
      
      const fetchedLogs = (logsRes.data as ActivityLog[]) || [];
      setLogs(fetchedLogs);

      const streak = calculateStreak(fetchedLogs);
      const sessionActive = localStorage.getItem("unsit_session_active") === "true";
      
      // Load last break from localStorage, fallback to last fetched log
      let localLastBreak = Number(localStorage.getItem("unsit_last_break_time") || "0");
      if (localLastBreak === 0 && fetchedLogs.length > 0) {
        localLastBreak = new Date(fetchedLogs[0].completed_at).getTime();
        localStorage.setItem("unsit_last_break_time", String(localLastBreak));
      }
      setLastBreakTime(localLastBreak);

      const sittingMinutes = calculateSittingMinutes(sessionActive, localLastBreak);

      if (statsRes.data) {
        const activeStats = statsRes.data as UserStats;
        setStats({ ...activeStats, streak, sitting_minutes: sittingMinutes });

        // Auto-update changed statistics to keep DB synced
        if (activeStats.streak !== streak || activeStats.sitting_minutes !== sittingMinutes) {
          await supabase
            .from("user_stats")
            .update({ streak, sitting_minutes: sittingMinutes })
            .eq("user_id", user.id);
        }
      }
      
      if (goalsRes.data) setGoals(goalsRes.data as FitnessGoal[]);
    } catch (err) {
      console.error("Error fetching user data:", err);
    } finally {
      setLoading(false);
    }
  }, [user, calculateStreak, calculateSittingMinutes]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time ticking sitting timer (re-calculates sitting time every 10 seconds)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      const currentSittingMins = calculateSittingMinutes(isSessionActive, lastBreakTime);
      
      setStats((s: UserStats | null) => {
        if (!s) return null;
        if (s.sitting_minutes === currentSittingMins) return s;
        
        // Sync to backend background
        supabase
          .from("user_stats")
          .update({ sitting_minutes: currentSittingMins })
          .eq("user_id", user.id);

        return { ...s, sitting_minutes: currentSittingMins };
      });
    }, 10000); // 10 seconds interval

    return () => clearInterval(interval);
  }, [user, isSessionActive, lastBreakTime, calculateSittingMinutes]);

  // Settings: Personality modification
  const updatePersonality = useCallback(
    async (mode: "savage" | "funny" | "calm") => {
      if (!user) return;
      await supabase.from("profiles").update({ personality_mode: mode }).eq("user_id", user.id);
      setProfile((p: Profile | null) => (p ? { ...p, personality_mode: mode } : null));
    },
    [user]
  );

  // Settings: Alert threshold interval modification
  const updateAlertThreshold = useCallback(
    async (mins: number) => {
      if (!user) return;
      await supabase.from("profiles").update({ alert_threshold: mins }).eq("user_id", user.id);
      setProfile((p: Profile | null) => (p ? { ...p, alert_threshold: mins } : null));
    },
    [user]
  );

  // Session: Start work session
  const startSession = useCallback(async () => {
    const now = Date.now();
    localStorage.setItem("unsit_session_active", "true");
    localStorage.setItem("unsit_session_start_time", String(now));
    localStorage.setItem("unsit_last_break_time", String(now));
    setIsSessionActive(true);
    setSessionStartTime(now);
    setLastBreakTime(now);

    setStats((s: UserStats | null) => {
      if (!s) return null;
      if (user) {
        supabase
          .from("user_stats")
          .update({ sitting_minutes: 0 })
          .eq("user_id", user.id);
      }
      return { ...s, sitting_minutes: 0 };
    });
  }, [user]);

  // Session: Stop work session
  const stopSession = useCallback(async () => {
    localStorage.removeItem("unsit_session_active");
    localStorage.removeItem("unsit_session_start_time");
    localStorage.removeItem("unsit_last_break_time");
    setIsSessionActive(false);
    setSessionStartTime(0);
    setLastBreakTime(0);

    setStats((s: UserStats | null) => {
      if (!s) return null;
      if (user) {
        supabase
          .from("user_stats")
          .update({ sitting_minutes: 0 })
          .eq("user_id", user.id);
      }
      return { ...s, sitting_minutes: 0 };
    });
  }, [user]);

  // Log active workout and update state/level calculations
  const completeExercise = useCallback(
    async (exerciseName: string, xpEarned: number, durationSeconds: number) => {
      if (!user || !stats) return;

      // 1. Insert new activity log
      await supabase.from("activity_logs").insert({
        user_id: user.id,
        exercise_name: exerciseName,
        xp_earned: xpEarned,
        duration_seconds: durationSeconds,
      });

      // 2. Refresh active logs list
      const { data: newLogs } = await supabase
        .from("activity_logs")
        .select("*")
        .eq("user_id", user.id)
        .order("completed_at", { ascending: false })
        .limit(50);

      const updatedLogs = (newLogs as ActivityLog[]) || [];
      setLogs(updatedLogs);

      const streak = calculateStreak(updatedLogs);

      // 3. Level-up dynamic computations
      const newXp = stats.xp + xpEarned;
      const xpNeeded = (stats.level + 1) * 200;
      const leveledUp = newXp >= xpNeeded;
      
      const finalXp = leveledUp ? newXp - xpNeeded : newXp;
      const finalLevel = leveledUp ? stats.level + 1 : stats.level;

      const updates = {
        xp: finalXp,
        level: finalLevel,
        total_breaks: stats.total_breaks + 1,
        activity_score: Math.min(100, stats.activity_score + 4 + (leveledUp ? 2 : 0)),
        streak,
        sitting_minutes: 0, // Reset sitting time upon completion
      };

      await supabase.from("user_stats").update(updates).eq("user_id", user.id);
      setStats((s: UserStats | null) => (s ? { ...s, ...updates } : null));

      // Reset local last break time
      const now = Date.now();
      localStorage.setItem("unsit_last_break_time", String(now));
      setLastBreakTime(now);

      // 4. Update relative goals (goal_type: exercise or breaks)
      const updatedGoals = await Promise.all(
        goals.map(async (goal) => {
          if (goal.is_completed) return goal;
          
          let increment = 0;
          if (goal.goal_type === "breaks") increment = 1;
          else if (goal.goal_type === "xp") increment = xpEarned;
          else if (goal.goal_type === "exercise" && exerciseName.toLowerCase().includes(goal.title.split(" ")[0].toLowerCase())) {
            // e.g. "Squats" matches "10 Squats"
            increment = 1;
          }

          if (increment > 0) {
            const nextCount = goal.current_count + increment;
            const done = nextCount >= goal.target_count;
            await supabase
              .from("fitness_goals")
              .update({ current_count: nextCount, is_completed: done })
              .eq("id", goal.id);
            return { ...goal, current_count: nextCount, is_completed: done };
          }
          return goal;
        })
      );
      setGoals(updatedGoals);
    },
    [user, stats, goals, calculateStreak]
  );

  // Delete break activity log and dynamically adjust stats/streak
  const deleteActivityLog = useCallback(
    async (logId: string) => {
      if (!user || !stats) return;

      try {
        // 1. Delete from database
        await supabase.from("activity_logs").delete().eq("id", logId);

        // 2. Update local logs list
        const updatedLogs = logs.filter((log) => log.id !== logId);
        setLogs(updatedLogs);

        // 3. Recalculate streak and sitting minutes based on remaining history
        const streak = calculateStreak(updatedLogs);
        
        let localLastBreak = 0;
        if (updatedLogs.length > 0) {
          localLastBreak = new Date(updatedLogs[0].completed_at).getTime();
        }
        localStorage.setItem("unsit_last_break_time", String(localLastBreak));
        setLastBreakTime(localLastBreak);

        const sittingMinutes = calculateSittingMinutes(isSessionActive, localLastBreak);
 
        // 4. Adjust stats
        const updates = {
          total_breaks: Math.max(0, stats.total_breaks - 1),
          streak,
          sitting_minutes: sittingMinutes,
        };
 
        await supabase.from("user_stats").update(updates).eq("user_id", user.id);
        setStats((s: UserStats | null) => (s ? { ...s, ...updates } : null));
      } catch (err) {
        console.error("Error deleting activity log:", err);
      }
    },
    [user, stats, logs, isSessionActive, calculateStreak, calculateSittingMinutes]
  );

  // CRUD: Add Goal
  const addGoal = useCallback(
    async (title: string, goalType: "breaks" | "xp" | "exercise", targetCount: number, deadline?: string) => {
      if (!user) return;
      const { data } = await supabase
        .from("fitness_goals")
        .insert({
          user_id: user.id,
          title,
          goal_type: goalType,
          target_count: targetCount,
          deadline: deadline || null,
        })
        .select()
        .single();

      if (data) {
        setGoals((g) => [data as FitnessGoal, ...g]);
      }
    },
    [user]
  );

  // CRUD: Update Goal Count
  const updateGoalProgress = useCallback(
    async (goalId: string, currentCount: number) => {
      if (!user) return;
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      
      const isCompleted = currentCount >= goal.target_count;
      await supabase
        .from("fitness_goals")
        .update({ current_count: currentCount, is_completed: isCompleted })
        .eq("id", goalId);

      setGoals((g) =>
        g.map((gl) => (gl.id === goalId ? { ...gl, current_count: currentCount, is_completed: isCompleted } : gl))
      );
    },
    [user, goals]
  );

  // CRUD: Delete Goal
  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!user) return;
      await supabase.from("fitness_goals").delete().eq("id", goalId);
      setGoals((g) => g.filter((gl) => gl.id !== goalId));
    },
    [user]
  );

  return {
    profile,
    stats,
    logs,
    goals,
    loading,
    isSessionActive,
    startSession,
    stopSession,
    updatePersonality,
    updateAlertThreshold,
    completeExercise,
    deleteActivityLog,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    refetch: fetchData,
  };
}
