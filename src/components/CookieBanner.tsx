import { useState, useEffect } from "react";
import { Cookie, X } from "lucide-react";

export default function CookieBanner() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Check if consent has already been given
    const consent = localStorage.getItem("unsit_cookie_consent");
    if (!consent) {
      // Delay slightly for smooth transition
      const timer = setTimeout(() => setIsOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleConsent = (choice: "accept" | "essential") => {
    localStorage.setItem("unsit_cookie_consent", choice);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-50 animate-slide-up">
      <div className="glass-panel-cyan border-neon-cyan/30 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-neon-cyan/5 blur-xl pointer-events-none" />
        
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-neon-cyan/10 border border-neon-cyan/20 text-neon-cyan animate-pulse">
            <Cookie className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold font-heading text-white flex items-center justify-between">
              Cookie Consent 🍪
              <button 
                onClick={() => handleConsent("essential")}
                className="text-gray-500 hover:text-white transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </h4>
            <p className="text-xs text-gray-400 font-sans mt-1 leading-relaxed">
              We use essential cookies to keep you signed in and save your desk-break settings. We do not use tracking or advertising cookies.
            </p>
          </div>
        </div>

        {/* CTAs */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => handleConsent("essential")}
            className="flex-1 py-2 px-3 rounded-xl border border-white/10 text-xs font-semibold text-gray-300 hover:bg-white/5 hover:text-white transition-all select-none"
          >
            Essential Only
          </button>
          <button
            onClick={() => handleConsent("accept")}
            className="flex-1 py-2 px-3 rounded-xl gradient-bg-cyan shadow-neon-cyan text-xs font-bold text-white hover:opacity-90 transition-all select-none"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
