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
  
  const [consentDataCollection, setConsentDataCollection] = useState(false);
  const [consentTermsPrivacy, setConsentTermsPrivacy] = useState(false);
  const [activeModal, setActiveModal] = useState<"privacy" | "terms" | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!isLogin && (!consentDataCollection || !consentTermsPrivacy)) {
      showFeedback("error", "You must agree to the Terms of Service and data collection policy to sign up.");
      return;
    }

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

          {!isLogin && (
            <div className="space-y-4 pt-1 mb-2">
              {/* Consent 1: GDPR Information Disclosure */}
              <label className="flex items-start gap-3 cursor-pointer select-none text-[11px] text-gray-400 font-sans leading-relaxed text-left">
                <input
                  type="checkbox"
                  checked={consentDataCollection}
                  onChange={(e) => setConsentDataCollection(e.target.checked)}
                  className="mt-1 h-3.5 w-3.5 rounded border-white/10 bg-slate-900 text-neon-coral focus:ring-neon-coral focus:ring-offset-slate-950 transition-all shrink-0"
                />
                <span>
                  To enable us to deliver the Unsit service, we collect the following information: email address, fitness goals and exercise history. We <strong className="text-gray-300">NEVER</strong> share or sell this data to any third parties. We may contact you from time to time with updates on our service offerings. We will keep this data until notified by you using email at the following address: <a href="mailto:iant@ciculu.com" className="text-neon-coral hover:underline">iant@ciculu.com</a>.
                </span>
              </label>

              {/* Consent 2: Terms and Privacy Policy */}
              <label className="flex items-start gap-3 cursor-pointer select-none text-[11px] text-gray-400 font-sans leading-relaxed text-left">
                <input
                  type="checkbox"
                  checked={consentTermsPrivacy}
                  onChange={(e) => setConsentTermsPrivacy(e.target.checked)}
                  className="mt-1 h-3.5 w-3.5 rounded border-white/10 bg-slate-900 text-neon-coral focus:ring-neon-coral focus:ring-offset-slate-950 transition-all shrink-0"
                />
                <span>
                  I agree to the{" "}
                  <button
                    type="button"
                    onClick={() => setActiveModal("privacy")}
                    className="text-neon-coral hover:underline font-semibold"
                  >
                    Privacy Policy
                  </button>{" "}
                  and{" "}
                  <button
                    type="button"
                    onClick={() => setActiveModal("terms")}
                    className="text-neon-coral hover:underline font-semibold"
                  >
                    Terms of Service
                  </button>
                  . I understand my data will be used to deliver the exercise program.
                </span>
              </label>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading || (!isLogin && (!consentDataCollection || !consentTermsPrivacy))}
            className={`w-full py-3.5 rounded-2xl font-heading font-bold text-sm tracking-wide text-white uppercase transition-all duration-300 ${
              isLogin ? "gradient-bg-cyan shadow-neon-cyan hover:opacity-90" : "gradient-bg-coral shadow-neon-coral hover:opacity-90"
            } disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none active:scale-[0.98] select-none`}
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
                setConsentDataCollection(false);
                setConsentTermsPrivacy(false);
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

      {/* Policy Modals */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl relative max-h-[85vh] flex flex-col">
            <h3 className="text-lg font-bold text-white font-heading mb-4 flex items-center justify-between border-b border-white/5 pb-3">
              {activeModal === "privacy" ? "Privacy Policy" : "Terms of Service"}
              <button
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white transition-all text-gray-400 text-xs px-2.5 font-bold"
              >
                Close
              </button>
            </h3>
            
            <div className="flex-1 overflow-y-auto text-xs text-gray-300 font-sans space-y-4 pr-1 scroll-hide">
              {activeModal === "privacy" ? (
                <>
                  <p className="font-semibold text-white">Last Updated: June 2026</p>
                  <p>
                    Unsit is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your data when you use our web application.
                  </p>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">1. Information We Collect</h4>
                  <p>
                    To deliver our gamified desk-break service, we collect and store:
                  </p>
                  <ul className="list-disc list-inside space-y-1 pl-2 text-gray-400">
                    <li>Your email address (for account creation, security, and verification).</li>
                    <li>Fitness goals and preferences (alert thresholds, customized timings).</li>
                    <li>Exercise history and completion logs (completed workouts, earned Unsit points).</li>
                  </ul>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">2. How We Use Your Information</h4>
                  <p>
                    We use your data solely to calculate your sitting intervals, track your scores/streak on the leaderboard, and personalize your experience. We <strong className="text-white">never</strong> sell, rent, or share your personal data with third parties.
                  </p>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">3. Data Retention & Your Rights</h4>
                  <p>
                    Under GDPR, you have the right to access, rectify, or erase your data at any time. We will retain your information until you request its deletion. If you wish to delete your account and all associated logs, email us at <a href="mailto:iant@ciculu.com" className="text-neon-coral hover:underline">iant@ciculu.com</a> and we will process your request promptly.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-white">Last Updated: June 2026</p>
                  <p>
                    By creating an account or using Unsit, you agree to comply with and be bound by the following Terms of Service.
                  </p>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">1. Use of the Service</h4>
                  <p>
                    Unsit is designed to encourage movement and reduce sedentary behavior. It is provided for personal, non-commercial use. The exercise suggestions (stretches, squats, etc.) are meant for healthy individuals.
                  </p>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">2. Health & Safety Disclaimer</h4>
                  <p>
                    You should consult your doctor before starting any new exercise routine. If you feel pain, discomfort, or dizziness during any Unsit activity, stop immediately. We are not responsible for any physical injuries or health conditions resulting from the use of our service.
                  </p>
                  <h4 className="font-bold text-white font-heading text-sm mt-3">3. Account Security</h4>
                  <p>
                    You are responsible for maintaining the confidentiality of your account credentials. Contact us at <a href="mailto:iant@ciculu.com" className="text-neon-coral hover:underline">iant@ciculu.com</a> if you suspect any unauthorized access.
                  </p>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-white/5 mt-4 flex justify-end">
              <button
                onClick={() => setActiveModal(null)}
                className="py-2 px-4 rounded-xl gradient-bg-cyan text-xs font-bold text-white shadow-neon-cyan hover:opacity-95 transition-all select-none"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
