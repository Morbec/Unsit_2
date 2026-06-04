

import { useState } from "react";
import { FitnessGoal } from "@/lib/supabaseClient";
import { Target, Calendar, Plus, Trash2, ChevronLeft, Dumbbell, Zap } from "lucide-react";

interface Props {
  goals: FitnessGoal[];
  onAdd: (title: string, goalType: "breaks" | "xp" | "exercise", targetCount: number, deadline?: string) => Promise<void>;
  onUpdate: (id: string, currentCount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onBack: () => void;
}

export default function FitnessGoals({ goals, onAdd, onUpdate, onDelete, onBack }: Props) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [goalType, setGoalType] = useState<"breaks" | "xp" | "exercise">("breaks");
  const [targetCount, setTargetCount] = useState(5);
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || targetCount <= 0) return;

    setLoading(true);
    try {
      await onAdd(title.trim(), goalType, targetCount, deadline || undefined);
      setTitle("");
      setGoalType("breaks");
      setTargetCount(5);
      setDeadline("");
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleIncrement = async (goal: FitnessGoal) => {
    if (goal.current_count >= goal.target_count) return;
    const nextCount = goal.current_count + 1;
    await onUpdate(goal.id, nextCount);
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
          <h1 className="text-xl font-bold text-white font-heading">Movement Goals 🎯</h1>
          <p className="text-xs text-gray-400 font-sans">Set, track, and complete fitness targets</p>
        </div>
      </div>

      {/* Stats Quick Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-panel rounded-2xl p-4 border border-white/5">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">ACTIVE GOALS</span>
          <p className="text-2xl font-bold font-heading text-neon-cyan mt-1">
            {goals.filter((g) => !g.is_completed).length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4 border border-white/5">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">COMPLETED</span>
          <p className="text-2xl font-bold font-heading text-neon-emerald mt-1">
            {goals.filter((g) => g.is_completed).length}
          </p>
        </div>
      </div>

      {/* Form Trigger / Accordion */}
      {!showAddForm ? (
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full py-3 rounded-2xl bg-white/5 border border-dashed border-white/10 text-gray-400 hover:text-white hover:border-neon-cyan/50 hover:bg-white/10 transition-all font-heading font-semibold text-xs flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          CREATE NEW MOVEMENT GOAL
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-4 border border-neon-cyan/20 space-y-4 animate-fade-in">
          <h3 className="text-xs font-heading font-bold text-neon-cyan tracking-wider">
            NEW FITNESS TARGET
          </h3>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">GOAL TITLE</label>
              <input
                type="text"
                required
                placeholder="e.g. 50 Squats this week, Walk 5 times"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/50 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/20 text-xs transition-all"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(["breaks", "xp", "exercise"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setGoalType(type)}
                  className={`py-2 rounded-xl text-[10px] uppercase font-bold tracking-wider transition-all border ${
                    goalType === type
                      ? "bg-neon-cyan/10 border-neon-cyan/35 text-neon-cyan"
                      : "bg-white/5 border-white/5 text-gray-400 hover:bg-white/10"
                  }`}
                >
                  {type === "breaks" ? "Breaks" : type === "xp" ? "Points Gain" : "Workout"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">TARGET COUNT</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={targetCount}
                  onChange={(e) => setTargetCount(Number(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl bg-slate-950/50 border border-white/10 text-white focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/20 text-xs transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">DEADLINE (OPTIONAL)</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-950/50 border border-white/10 text-white focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/20 text-xs transition-all"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl font-heading font-bold text-xs uppercase gradient-bg-cyan text-white shadow-neon-cyan hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {loading ? "SAVING..." : "ADD TARGET 🎯"}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white transition-all hover:bg-white/5"
            >
              CANCEL
            </button>
          </div>
        </form>
      )}

      {/* Goal Lists */}
      <div className="space-y-4">
        <h2 className="text-xs font-heading font-bold text-gray-400 tracking-wider">YOUR TRACKED GOALS</h2>

        {goals.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 border border-white/5 text-center">
            <span className="text-2xl animate-float inline-block">🚀</span>
            <p className="text-xs text-gray-400 font-sans mt-2">No active fitness goals. Create one above!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((goal) => {
              const progressPercent = Math.min(100, Math.round((goal.current_count / goal.target_count) * 100));

              return (
                <div
                  key={goal.id}
                  className={`glass-panel rounded-2xl p-4 border transition-all ${
                    goal.is_completed ? "border-neon-emerald/20 bg-neon-emerald/[0.01]" : "border-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-xl border ${
                        goal.is_completed
                          ? "bg-neon-emerald/10 border-neon-emerald/20 text-neon-emerald"
                          : "bg-white/5 border-white/10 text-neon-cyan"
                      }`}>
                        {goal.goal_type === "breaks" ? (
                          <Target className="w-4 h-4" />
                        ) : goal.goal_type === "xp" ? (
                          <Zap className="w-4 h-4" />
                        ) : (
                          <Dumbbell className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <h4 className={`text-sm font-bold font-heading ${goal.is_completed ? "text-gray-400 line-through" : "text-white"}`}>
                          {goal.title}
                        </h4>
                        
                        {goal.deadline && (
                          <span className="text-[9px] text-gray-500 font-sans flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            UNTIL {new Date(goal.deadline).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onDelete(goal.id)}
                      className="p-1.5 rounded-lg border border-white/5 bg-white/5 hover:bg-neon-coral/10 hover:border-neon-coral/30 hover:text-neon-coral text-gray-500 transition-all active:scale-90"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1.5 mt-3">
                    <div className="flex justify-between items-center text-[10px] font-sans">
                      <span className="text-gray-400">PROGRESS</span>
                      <span className={goal.is_completed ? "text-neon-emerald font-bold" : "text-white font-semibold"}>
                        {goal.current_count} / {goal.target_count} ({progressPercent}%)
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          goal.is_completed ? "gradient-bg-emerald" : "gradient-bg-cyan"
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Click incrementer */}
                  {!goal.is_completed && (
                    <div className="mt-3 flex justify-end">
                      <button
                        onClick={() => handleIncrement(goal)}
                        className="py-1 px-3 rounded-lg border border-neon-cyan/30 bg-neon-cyan/5 hover:bg-neon-cyan/15 text-[10px] font-heading font-bold text-neon-cyan transition-all active:scale-[0.96]"
                      >
                        + LOG COUNT
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
