import { useState } from "react";
import { supabase, isMock } from "@/lib/supabaseClient";
import { Shield, Sparkles, User, Mail, Lock, AlertCircle, CheckCircle2 } from "lucide-react";

interface Props {
  onSuccess?: () => void;
}

export default function AuthContainer({ onSuccess }: Props) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLoading(true);

    try {
      if (isLogin) {
        // Sign In
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        
        showFeedback("success", "Welcome back! Accessing dashboard...");
        if (onSuccess) {
          setTimeout(onSuccess, 800);
        }
      } else {
        // Sign Up
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName || email.split("@")[0] },
          },
        });
        if (error) throw error;

        if (isMock) {
          showFeedback("success", "Mock account created successfully! Accessing dashboard...");
          if (onSuccess) {
            setTimeout(onSuccess, 800);
          }
        } else {
          showFeedback("success", "Account created! Check your email to confirm 📧");
          setIsLogin(true);
        }
      }
    } catch (err: any) {
      showFeedback("error", err.message || "Authentication failed. Please verify credentials.");
    } finally {
      setLoading(false);
    }
  };

  const triggerMockAutologin = async () => {
    setFeedback(null);
    setLoading(true);
    try {
      await supabase.auth.signUp({
        email: "champion@unsit.com",
        password: "password123",
        options: { data: { display_name: "Unsit Hero" } },
      });
      showFeedback("success", "Accessing application dashboard...");
      if (onSuccess) {
        setTimeout(onSuccess, 800);
      }
    } catch (err: any) {
      showFeedback("error", "Mock autologin failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-cyber-dark overflow-hidden">
      {/* Background Animated Blobs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-neon-cyan/10 blur-[100px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[400px] h-[400px] rounded-full bg-neon-coral/10 blur-[120px] pointer-events-none animate-pulse" style={{ animationDelay: "2s" }} />

      {/* Auth Card Container */}
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 relative z-10 border border-white/5 shadow-2xl transition-all duration-300">
        
        {/* Brand Header */}
        <div className="text-center mb-8 relative">
          <div className="inline-flex p-3 rounded-2xl bg-white/5 border border-white/10 mb-3 animate-float">
            <Sparkles className="w-8 h-8 text-neon-cyan" />
          </div>
          <h1 className="text-4xl font-bold font-heading mb-1 select-none">
            Un<span className="gradient-text-coral font-extrabold">Sit</span> 🪑
          </h1>
          <p className="text-sm text-gray-400 font-sans">
            Get up, stretch, level up. Your spine will thank you.
          </p>

          {isMock && (
            <div className="mt-3 inline-block px-3 py-1 rounded-full text-xs font-semibold bg-neon-cyan/10 border border-neon-cyan/20 text-neon-cyan">
              Offline Mock Mode Active
            </div>
          )}
        </div>

        {/* Feedback Alert Panel */}
        {feedback && (
          <div
            className={`flex items-start gap-3 p-4 mb-5 rounded-2xl border text-sm font-sans animate-fade-in ${
              feedback.type === "success"
                ? "bg-neon-emerald/10 border-neon-emerald/30 text-neon-emerald"
                : "bg-neon-coral/10 border-neon-coral/30 text-neon-coral"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <p className="leading-snug">{feedback.message}</p>
          </div>
        )}

        {/* Forms */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-400 ml-1">DISPLAY NAME</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="e.g. FitChampion"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900/50 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/30 text-sm transition-all"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-400 ml-1">EMAIL ADDRESS</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="email"
                required
                placeholder="e.g. champ@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900/50 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/30 text-sm transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-400 ml-1">PASSWORD</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900/50 border border-white/10 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/30 text-sm transition-all"
              />
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-2xl font-heading font-bold text-sm tracking-wide text-white uppercase transition-all duration-300 ${
              isLogin ? "gradient-bg-cyan shadow-neon-cyan hover:opacity-90" : "gradient-bg-coral shadow-neon-coral hover:opacity-90"
            } disabled:opacity-50 active:scale-[0.98] select-none`}
          >
            {loading ? "AUTHENTICATING..." : isLogin ? "LOG IN 🚀" : "SIGN UP 🚀"}
          </button>
        </form>

        {/* Mock autologin convenience trigger */}
        {isMock && (
          <div className="mt-5 pt-4 border-t border-white/5">
            <button
              onClick={triggerMockAutologin}
              type="button"
              disabled={loading}
              className="w-full py-2.5 rounded-xl font-heading text-xs font-semibold text-neon-cyan border border-neon-cyan/30 bg-neon-cyan/5 hover:bg-neon-cyan/15 hover:border-neon-cyan/50 transition-all duration-200 flex items-center justify-center gap-2"
            >
              <Shield className="w-3.5 h-3.5" />
              ONE-CLICK OFF-LINE PREVIEW
            </button>
          </div>
        )}

        {/* Form Toggle Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400 font-sans">
            {isLogin ? "New to Unsit?" : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setFeedback(null);
              }}
              type="button"
              className={`font-semibold underline ml-1 hover:text-white transition-colors ${
                isLogin ? "text-neon-cyan" : "text-neon-coral"
              }`}
            >
              {isLogin ? "Create an account" : "Sign in here"}
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
