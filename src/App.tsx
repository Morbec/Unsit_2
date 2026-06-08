import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useUserData } from "@/hooks/useUserData";
import AuthContainer from "@/components/AuthContainer";
import Dashboard from "@/components/Dashboard";
import CookieBanner from "@/components/CookieBanner";
import { Sparkles } from "lucide-react";

function AppContent() {
  const { user, loading: authLoading, signOut } = useAuth();
  
  // Connect hooks
  const {
    profile,
    stats,
    logs,
    goals,
    loading: dataLoading,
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
  } = useUserData();

  // Dynamic Neon Loading Screen
  if (authLoading || (user && dataLoading)) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-cyber-dark relative overflow-hidden">
        {/* Glow backdrop */}
        <div className="absolute w-72 h-72 rounded-full bg-neon-cyan/5 blur-[80px]" />
        
        <div className="text-center space-y-4 animate-pulse relative z-10 select-none">
          <div className="inline-flex p-4 rounded-3xl bg-white/5 border border-white/10 animate-spin">
            <Sparkles className="w-10 h-10 text-neon-cyan" />
          </div>
          <h2 className="text-xl font-bold font-heading text-white">ACCESSING UNSIT...</h2>
          <p className="text-xs text-gray-500 font-sans tracking-wide">
            Calibrating coach modules and loading active stats
          </p>
        </div>
      </div>
    );
  }

  // Not Logged In -> Show Auth
  if (!user) {
    return (
      <>
        <AuthContainer />
        <CookieBanner />
      </>
    );
  }

  // Logged In -> Show Dashboard
  return (
    <div className="min-h-screen w-full bg-cyber-dark text-gray-200 antialiased overflow-x-hidden pb-12">
      <Dashboard
        profile={profile}
        stats={stats}
        logs={logs}
        goals={goals}
        isSessionActive={isSessionActive}
        startSession={startSession}
        stopSession={stopSession}
        completeExercise={completeExercise}
        addGoal={addGoal}
        updateGoalProgress={updateGoalProgress}
        deleteGoal={deleteGoal}
        updatePersonality={updatePersonality}
        updateAlertThreshold={updateAlertThreshold}
        deleteActivityLog={deleteActivityLog}
        onSignOut={signOut}
      />
      <CookieBanner />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
