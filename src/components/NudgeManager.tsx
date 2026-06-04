

import { useState, useEffect, useMemo } from "react";
import { Bell, Volume2, VolumeX, Flame, X, Clock } from "lucide-react";

export interface Exercise {
  name: string;
  icon: string;
  xp: number;
  duration: number;
}

interface Props {
  open: boolean;
  isAutoAlert: boolean;
  personality: "savage" | "funny" | "calm";
  sittingMinutes: number;
  alertThreshold: number;
  onDone: (exercise: Exercise) => void;
  onSkip: () => void;
  onPersonalityChange?: (p: "savage" | "funny" | "calm") => void;
  onAlertThresholdChange?: (mins: number) => void;
}

export const EXERCISES: Exercise[] = [
  { name: "10 Squats", icon: "🏋️", xp: 50, duration: 300 },
  { name: "20 Jumping Jacks", icon: "⭐", xp: 75, duration: 300 },
  { name: "15 Second Plank", icon: "💪", xp: 50, duration: 300 },
  { name: "10 Desk Push-ups", icon: "🫸", xp: 50, duration: 300 },
  { name: "30 Second Stretch", icon: "🧘", xp: 25, duration: 300 },
  { name: "15 Calf Raises", icon: "🦵", xp: 25, duration: 300 },
  { name: "20 High Knees", icon: "🏃", xp: 75, duration: 300 },
  { name: "15 Arm Circles", icon: "🔄", xp: 25, duration: 300 },
];

const COACH_LABELS = {
  savage: "Savage Coach 😈",
  funny: "Comedy Coach 😂",
  calm: "Zen Guide 🧘",
};

const AI_MESSAGES: Record<"savage" | "funny" | "calm", string[]> = {
  savage: [
    "You've been sitting for {mins} minutes… your spine is filing a class-action lawsuit 📋",
    "Hey! Your chair just texted: 'I want a divorce'. 💔",
    "Your glutes have officially joined the witness protection program. Wake them up! 🔌",
    "{mins} minutes sitting?! Sloths are running marathons compared to you. 🦥",
    "You are fusing with the upholstery at this point. Stand up, ZOMBIE! 🧟",
  ],
  funny: [
    "You've been sitting for {mins} minutes… your legs just left a voicemail: 'Remember us?' 📱",
    "Plot twist: your chair is the villain. Stand up and defeat it! 🦸",
    "Move now or I'll tell your boss you're napping 😏",
    "{mins} minutes of sitting? That's a new world record nobody wanted 🏅",
    "Your posture is currently shaped like a cooked shrimp. Straighten out! 🍤",
  ],
  calm: [
    "It's been {mins} minutes. Let's take a gentle, mindful breath together 🌿",
    "Your shoulders are up near your ears. Let them drop and relax 🧘",
    "A gentle stretch would feel wonderful right now. Shall we? ✨",
    "Time for a mindful movement break. You deserve a moment of self-love 💚",
    "Let's give your body some care after {mins} minutes of focus 🌸",
  ],
};

// Ascent pentatonic synthesiser chime
export const playChime = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const playTone = (freq: number, startTime: number, duration: number) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.08, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = audioCtx.currentTime;
    playTone(523.25, now, 0.35);       // C5
    playTone(659.25, now + 0.08, 0.35); // E5
    playTone(783.99, now + 0.16, 0.45); // G5
    playTone(987.77, now + 0.24, 0.55); // B5
  } catch (e) {
    console.error("Synthesizer failed to execute:", e);
  }
};

export default function NudgeManager({
  open,
  isAutoAlert,
  personality,
  sittingMinutes,
  alertThreshold,
  onDone,
  onSkip,
  onPersonalityChange,
  onAlertThresholdChange,
}: Props) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [desktopEnabled, setDesktopEnabled] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDuration, setCustomDuration] = useState(300);
  const [customIntensity, setCustomIntensity] = useState<1 | 2 | 3>(2);
  const [exercisePresets, setExercisePresets] = useState<Exercise[]>([]);

  // Load custom-curated exercise list from local storage
  useEffect(() => {
    const saved = localStorage.getItem("unsit_preset_exercises");
    if (saved) {
      try {
        setExercisePresets(JSON.parse(saved));
      } catch (e) {
        setExercisePresets(EXERCISES);
      }
    } else {
      setExercisePresets(EXERCISES);
      localStorage.setItem("unsit_preset_exercises", JSON.stringify(EXERCISES));
    }
  }, []);

  const handleDeleteExercise = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = exercisePresets.filter((ex) => ex.name !== name);
    setExercisePresets(updated);
    localStorage.setItem("unsit_preset_exercises", JSON.stringify(updated));
  };

  const handleResetPresets = () => {
    setExercisePresets(EXERCISES);
    localStorage.setItem("unsit_preset_exercises", JSON.stringify(EXERCISES));
  };

  // Pick random message
  const coachMessage = useMemo(() => {
    if (!isAutoAlert) {
      const welcomeMessages = {
        savage: [
          "Still breathing? Stand up and prove it! 💀",
          "Back for more abuse? Get up and start moving! 😈",
          "Your chair is slowly absorbing you. Escape now! 🧟",
        ],
        funny: [
          "Ready to stand up? Your legs missed you! 🦵",
          "Time to shake those tailfeathers! 🦚",
          "Step away from the screen, it won't run away! 🖥️",
        ],
        calm: [
          "Welcome back. Let's take a peaceful moment to stretch 🌿",
          "Ready for some gentle movement? Breathe in, breathe out 🧘",
          "Take a mindful step away from your desk 🌸",
        ],
      };
      const messages = welcomeMessages[personality];
      return messages[Math.floor(Math.random() * messages.length)] || "Time for a healthy break! ⚡";
    }

    const messages = AI_MESSAGES[personality];
    const minsText = sittingMinutes > 0 ? String(sittingMinutes) : String(alertThreshold);
    const msg = messages[Math.floor(Math.random() * messages.length)] || messages[0];
    return msg.replace("{mins}", minsText);
  }, [personality, sittingMinutes, open, isAutoAlert, alertThreshold]);

  // Request browser Notifications permissions
  useEffect(() => {
    if ("Notification" in window) {
      setDesktopEnabled(Notification.permission === "granted");
    }
  }, []);

  const toggleDesktopNotifications = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications.");
      return;
    }

    if (Notification.permission === "granted") {
      setDesktopEnabled(false);
      // Note: permissions can't be programmatically revoked, but we can set app state
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setDesktopEnabled(true);
      new Notification("Unsit Alerts Enabled!", {
        body: "Your Cyber-Neon Coach will alert you when you have been sitting too long.",
        icon: "/favicon.ico",
      });
    }
  };

  // Trigger notification exactly ONCE when the modal opens as an auto-alert
  useEffect(() => {
    if (open && isAutoAlert) {
      if (soundEnabled) playChime();
      if (desktopEnabled) {
        new Notification("Stand Up Alert! ⚠️", {
          body: coachMessage,
          tag: "unsit-nudge",
        });
      }
    }
  }, [open, isAutoAlert]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const points = customIntensity === 1 ? 25 : customIntensity === 2 ? 50 : 75;
    const newExercise: Exercise = {
      name: customName.trim(),
      icon: "🎯",
      xp: points,
      duration: customDuration,
    };

    // Save permanently into presets list
    const updated = [newExercise, ...exercisePresets];
    setExercisePresets(updated);
    localStorage.setItem("unsit_preset_exercises", JSON.stringify(updated));

    onDone(newExercise);
    setCustomName("");
    setCustomDuration(300);
    setCustomIntensity(2);
    setShowCustom(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a13]/80 backdrop-blur-md p-4 animate-fade-in">
      {/* Glow Backdrops */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-neon-cyan/5 blur-[80px]" />

      <div className="w-full max-w-md glass-panel-cyan rounded-3xl p-6 relative overflow-hidden shadow-2xl animate-float">
        {/* Close Button */}
        <button
          onClick={onSkip}
          className="absolute right-4 top-4 p-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/15 transition-all text-gray-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Alert controls */}
        <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className={`flex h-2.5 w-2.5 rounded-full bg-neon-cyan ${isAutoAlert ? "animate-ping" : ""}`} />
            <span className="text-xs font-semibold text-neon-cyan tracking-wider font-sans uppercase">
              {isAutoAlert ? "COACH ALERT TRIGGERED" : "COACH SETTINGS & BREAKS"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const updated = !soundEnabled;
                setSoundEnabled(updated);
                if (updated) playChime();
              }}
              title={soundEnabled ? "Mute audio chimes" : "Unmute audio chimes"}
              className={`p-1.5 rounded-lg border transition-all ${
                soundEnabled
                  ? "bg-neon-cyan/10 border-neon-cyan/20 text-neon-cyan"
                  : "bg-white/5 border-white/10 text-gray-500 hover:text-white"
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={toggleDesktopNotifications}
              title={desktopEnabled ? "Desktop push notifications active" : "Enable desktop push notifications"}
              className={`p-1.5 rounded-lg border transition-all ${
                desktopEnabled
                  ? "bg-neon-emerald/10 border-neon-emerald/20 text-neon-emerald"
                  : "bg-white/5 border-white/10 text-gray-500 hover:text-white"
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Coach Speech Bubble */}
        <div className="text-center mb-6 space-y-3 relative z-10">
          <div className="inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-white/5 border border-white/10 text-gray-300">
            {COACH_LABELS[personality]}
          </div>

          <blockquote className="text-lg font-medium text-white italic leading-relaxed px-4">
            "{coachMessage}"
          </blockquote>

          {/* Settings Section (personality toggle + alert threshold slider) */}
          <div className="mt-4 pt-3 border-t border-white/5 flex flex-col items-center gap-2 bg-white/[0.02] rounded-2xl p-3">
            {/* Personality Selector */}
            <div className="w-full flex items-center justify-between text-[10px] text-gray-400 font-sans">
              <span>COACH STYLE</span>
              <div className="flex gap-1">
                {(["funny", "calm", "savage"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onPersonalityChange?.(mode)}
                    className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider transition-all ${
                      personality === mode
                        ? "bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/30"
                        : "bg-white/5 text-gray-500 hover:text-gray-300 border border-transparent"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Alert Threshold Setting */}
            {onAlertThresholdChange && (
              <div className="w-full flex items-center justify-between text-[10px] text-gray-400 font-sans mt-1 pt-1.5 border-t border-white/5">
                <span>ALERT TIMER INTERVAL</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={10}
                    max={120}
                    step={5}
                    value={alertThreshold}
                    onChange={(e) => onAlertThresholdChange(Number(e.target.value))}
                    className="w-24 h-1 accent-neon-cyan bg-white/10 rounded-lg cursor-pointer"
                  />
                  <span className="text-white font-bold min-w-[36px] text-right">{alertThreshold}m</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Exercises Selector grid */}
        {!showCustom ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading font-bold text-gray-400 tracking-wider">
                CHOOSE PHYSICAL ACTIVITY
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={handleResetPresets}
                  type="button"
                  className="text-[10px] font-bold text-gray-500 hover:text-gray-300 uppercase tracking-wider transition-all"
                >
                  Reset List
                </button>
                <span className="text-gray-700">|</span>
                <button
                  onClick={() => setShowCustom(true)}
                  className="text-xs font-semibold text-neon-cyan hover:underline flex items-center gap-1"
                >
                  + Custom Activity
                </button>
              </div>
            </div>

            {exercisePresets.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-white/10 rounded-2xl">
                <p className="text-xs text-gray-400">All exercise presets deleted.</p>
                <button
                  onClick={handleResetPresets}
                  className="mt-2 text-xs font-bold text-neon-cyan hover:underline uppercase tracking-wider"
                >
                  Reset Defaults
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1 scroll-hide">
                {exercisePresets.map((ex) => (
                  <div
                    key={ex.name}
                    className="group relative flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:bg-white/10 hover:border-neon-cyan/35 text-left transition-all cursor-pointer select-none"
                    onClick={() => {
                      if (soundEnabled) playChime();
                      onDone(ex);
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-4">
                      <span className="text-xl shrink-0">{ex.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-heading font-semibold text-white truncate leading-tight">{ex.name}</p>
                        <p className="text-[9px] text-gray-400 font-sans mt-0.5">
                          +{ex.xp} XP · {Math.floor(ex.duration / 60)}m
                        </p>
                      </div>
                    </div>

                    {/* Delete icon displayed on hover */}
                    <button
                      onClick={(e) => handleDeleteExercise(ex.name, e)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-500 hover:text-neon-coral hover:bg-neon-coral/10 transition-all opacity-0 group-hover:opacity-100"
                      title="Delete preset"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Not now */}
            <button
              onClick={onSkip}
              className="w-full py-2.5 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all text-xs font-semibold text-gray-400 hover:text-white"
            >
              Not right now, snooze for 5m 💤
            </button>
          </div>
        ) : (
          /* Custom exercise form */
          <form onSubmit={handleCustomSubmit} className="space-y-4 bg-white/5 border border-white/5 rounded-2xl p-4 animate-fade-in">
            <h3 className="text-xs font-heading font-bold text-neon-cyan tracking-wider">
              CREATE CUSTOM ACTIVITY
            </h3>

            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. 1 Min Plank, Push-ups..."
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/50 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/20 text-xs transition-all"
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-gray-400 text-[10px]">
                  <span>DURATION</span>
                  <span className="text-white font-semibold">{Math.floor(customDuration / 60)}m {customDuration % 60}s</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-3.5 h-3.5 text-gray-500" />
                  <input
                    type="range"
                    min={30}
                    max={600}
                    step={30}
                    value={customDuration}
                    onChange={(e) => setCustomDuration(Number(e.target.value))}
                    className="flex-1 accent-neon-cyan"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">EXERCISE INTENSITY</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 1, label: "Low (25 pts)" },
                    { value: 2, label: "Medium (50 pts)" },
                    { value: 3, label: "High (75 pts)" },
                  ] as const).map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-[10px] font-semibold transition-all cursor-pointer ${
                        customIntensity === opt.value
                          ? "bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan shadow-sm"
                          : "bg-slate-950/40 border-white/5 text-gray-400 hover:bg-white/5"
                      }`}
                    >
                      <input
                        type="radio"
                        name="intensity"
                        value={opt.value}
                        checked={customIntensity === opt.value}
                        onChange={() => setCustomIntensity(opt.value)}
                        className="sr-only"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-sans text-gray-400 pt-1">
                <span>REWARD</span>
                <span className="text-neon-cyan font-bold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 fill-neon-cyan text-neon-cyan animate-pulse" />
                  +{customIntensity === 1 ? 25 : customIntensity === 2 ? 50 : 75} Unsit Points
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!customName.trim()}
                className="flex-1 py-2.5 rounded-xl font-heading font-bold text-xs uppercase gradient-bg-cyan text-white shadow-neon-cyan hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                START ACTIVITY 🚀
              </button>
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-gray-400 hover:text-white transition-all hover:bg-white/5"
              >
                BACK
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
