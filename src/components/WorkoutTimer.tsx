import { useState, useEffect, useRef } from "react";
import { Exercise } from "@/components/NudgeManager";
import { Play, Pause, X, Check, RotateCcw, AlertTriangle } from "lucide-react";
import confetti from "canvas-confetti";

interface Props {
  exercise: Exercise;
  onComplete: (xp: number) => void;
  onBack: () => void;
}

export default function WorkoutTimer({ exercise, onComplete, onBack }: Props) {
  const [timeLeft, setTimeLeft] = useState(exercise.duration);
  const [isActive, setIsActive] = useState(true);
  const [completeStep, setCompleteStep] = useState(false);
  const timerRef = useRef<any>(null);

  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft / exercise.duration) * circumference;

  // Synthesize custom sound wave beep
  const playBeep = (freq: number, duration: number) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

      gain.gain.setValueAtTime(0, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.06, audioCtx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn("AudioContext failed to trigger beep:", e);
    }
  };

  // Launch spectacular Victory Confetti
  const triggerVictoryConfetti = () => {
    // 1. Center pop
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.5 },
      colors: ["#06b6d4", "#10b981", "#ff6b6b", "#f59e0b"],
    });

    // 2. Continuous side bursts
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#06b6d4", "#10b981"],
      });
    }, 150);

    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#ff6b6b", "#f59e0b"],
      });
    }, 300);
  };

  // Countdown timer mechanics
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        const nextTime = timeLeft - 1;
        setTimeLeft(nextTime);

        // Sound countdown ticks on final 3 seconds
        if (nextTime <= 3 && nextTime > 0) {
          playBeep(880, 0.08); // High beep
        }
      }, 1000);
    } else if (timeLeft === 0 && !completeStep) {
      handleWorkoutFinished();
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isActive, timeLeft, completeStep]);

  const handleWorkoutFinished = () => {
    setCompleteStep(true);
    setIsActive(false);
    
    // Victory chimes and confetti!
    playBeep(1046.5, 0.45); // Ascending victory note (C6)
    setTimeout(() => playBeep(1318.51, 0.6), 120); // (E6)
    
    triggerVictoryConfetti();
  };

  const handleCompleteSubmit = () => {
    onComplete(exercise.xp);
  };

  const toggleTimer = () => {
    setIsActive(!isActive);
    playBeep(isActive ? 440 : 660, 0.05); // low/high toggle beep
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(exercise.duration);
    setCompleteStep(false);
    playBeep(330, 0.1);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-6 bg-cyber-dark overflow-hidden">
      {/* Visual Glowing lights */}
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-[100px] pointer-events-none transition-all duration-1000 ${
        completeStep
          ? "bg-neon-emerald/15"
          : isActive
          ? "bg-neon-cyan/10"
          : "bg-neon-coral/10"
      }`} />

      {/* Main Glassmorphic Wrapper */}
      <div className={`w-full max-w-sm glass-panel rounded-3xl p-8 border text-center transition-all duration-300 ${
        completeStep ? "border-neon-emerald/30 shadow-neon-emerald" : "border-white/5"
      }`}>
        
        {/* Header Title */}
        <div className="mb-6 relative">
          <span className="text-3xl inline-block mb-2 animate-bounce">{exercise.icon}</span>
          <h1 className="text-2xl font-bold font-heading text-white tracking-tight leading-tight">
            {exercise.name}
          </h1>
          <p className="text-xs text-gray-400 font-sans mt-1">
            {completeStep 
              ? "Excellent work! Break recorded." 
              : `Focus: You have ${Math.round(exercise.duration / 60)} mins to take a break and complete this exercise. Do not return to your seat within this period!`}
          </p>
        </div>

        {/* Circular Progress Countdown Display */}
        <div className="relative w-52 h-52 mx-auto my-6 flex items-center justify-center select-none">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background ring */}
            <circle
              cx="104"
              cy="104"
              r={radius}
              className="stroke-slate-900/40 fill-none"
              strokeWidth="10"
            />
            {/* Countdown glowing ring */}
            <circle
              cx="104"
              cy="104"
              r={radius}
              className={`fill-none transition-all duration-300 ${
                completeStep
                  ? "stroke-neon-emerald"
                  : isActive
                  ? "stroke-neon-cyan"
                  : "stroke-neon-coral"
              }`}
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              style={{
                filter: completeStep
                  ? "drop-shadow(0 0 8px rgba(16, 185, 129, 0.6))"
                  : isActive
                  ? "drop-shadow(0 0 8px rgba(6, 182, 212, 0.6))"
                  : "drop-shadow(0 0 8px rgba(255, 107, 107, 0.6))",
              }}
            />
          </svg>

          {/* Time digits text */}
          <div className="absolute flex flex-col items-center justify-center">
            {completeStep ? (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neon-emerald/10 border border-neon-emerald/30 text-neon-emerald animate-pulse">
                <Check className="w-8 h-8" />
              </div>
            ) : (
              <>
                <span className="text-5xl font-extrabold font-heading text-white tabular-nums tracking-tight">
                  {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
                </span>
                <span className="text-[10px] text-gray-400 font-semibold tracking-widest uppercase mt-0.5">
                  remaining
                </span>
              </>
            )}
          </div>
        </div>

        {/* Unsit Points Score Alert */}
        <div className="mb-6">
          <div className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold font-sans border transition-all duration-300 ${
            completeStep
              ? "bg-neon-emerald/15 border-neon-emerald/30 text-neon-emerald shadow-neon-emerald"
              : "bg-white/5 border-white/10 text-neon-gold"
          }`}>
            <Flame className="w-4 h-4 fill-current" />
            <span>
              {completeStep 
                ? `+${exercise.xp} Unsit Points Earned` 
                : `+${exercise.xp} Unsit Points on Completion`}
            </span>
          </div>
        </div>

        {/* Buttons Controls */}
        <div className="flex items-center justify-center gap-3">
          {completeStep ? (
            /* Success CTA button */
            <button
              onClick={handleCompleteSubmit}
              className="w-full py-3.5 rounded-2xl font-heading font-bold text-sm tracking-wide text-white uppercase gradient-bg-emerald shadow-neon-emerald hover:opacity-90 active:scale-[0.98] transition-all"
            >
              RECORD BREAK & CONTINUE 🚀
            </button>
          ) : (
            /* Standard timer controls */
            <>
              <button
                onClick={onBack}
                title="Cancel Exercise"
                className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-neon-coral hover:border-neon-coral/30 hover:bg-neon-coral/5 active:scale-[0.96] transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <button
                onClick={toggleTimer}
                className={`flex-1 py-3.5 rounded-2xl font-heading font-bold text-xs uppercase text-white shadow-lg active:scale-[0.96] transition-all flex items-center justify-center gap-2 ${
                  isActive
                    ? "gradient-bg-coral shadow-neon-coral hover:opacity-90"
                    : "gradient-bg-cyan shadow-neon-cyan hover:opacity-90"
                }`}
              >
                {isActive ? (
                  <>
                    <Pause className="w-4 h-4 fill-white" />
                    PAUSE TIMER
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    RESUME TIMER
                  </>
                )}
              </button>

              <button
                onClick={resetTimer}
                title="Reset Countdown"
                className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:border-white/20 active:scale-[0.96] transition-all"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Safety Warning */}
        {!completeStep && (
          <div className="mt-6 flex items-start gap-2 p-3 bg-white/[0.02] border border-white/5 rounded-xl text-[10px] text-gray-400 text-left">
            <AlertTriangle className="w-3.5 h-3.5 text-neon-gold shrink-0 mt-0.5" />
            <p className="leading-snug">
              Stop immediately if you feel joint stress, dizziness, or strain. Work at your own comfortable pace!
            </p>
          </div>
        )}

      </div>
    </div>
  );
}

// Inline custom Flame icon since Lucide is loaded
function Flame({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 18c-1.657 0-3-1.343-3-3s1.343-3 3-3 3 1.343 3 3-1.343 3-3 3zm0-16c-3.5 3.5-5 8-5 11s2.239 5 5 5 5-2 5-5-2.5-7-5-11z" />
    </svg>
  );
}
