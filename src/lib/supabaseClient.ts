import { createClient } from "@supabase/supabase-js";

// Types from database schema
export interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  personality_mode: "savage" | "funny" | "calm";
  alert_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface UserStats {
  id: string;
  user_id: string;
  activity_score: number;
  sitting_minutes: number;
  streak: number;
  xp: number;
  level: number;
  total_breaks: number;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  exercise_name: string;
  duration_seconds: number;
  xp_earned: number;
  completed_at: string;
  created_at: string;
}

export interface FitnessGoal {
  id: string;
  user_id: string;
  title: string;
  goal_type: "breaks" | "xp" | "exercise";
  target_count: number;
  current_count: number;
  deadline: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

// 1. Detect Supabase credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

const isCredentialsValid =
  supabaseUrl.trim() !== "" &&
  supabaseUrl !== "your_supabase_url_here" &&
  supabaseAnonKey.trim() !== "" &&
  supabaseAnonKey !== "your_supabase_anon_key_here";

export const isMock = !isCredentialsValid;

// 2. High-Fidelity Mock Database Client Implementation
class MockDatabase {
  private getStorage<T>(key: string, defaults: T[]): T[] {
    const data = localStorage.getItem(`unsit_mock_${key}`);
    if (!data) {
      localStorage.setItem(`unsit_mock_${key}`, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(data);
  }

  private setStorage<T>(key: string, data: T[]): void {
    localStorage.setItem(`unsit_mock_${key}`, JSON.stringify(data));
  }

  // Active mock user session
  private getActiveUser() {
    const session = localStorage.getItem("unsit_mock_session");
    return session ? JSON.parse(session) : null;
  }

  private setActiveUser(user: any) {
    if (user) {
      localStorage.setItem("unsit_mock_session", JSON.stringify(user));
    } else {
      localStorage.removeItem("unsit_mock_session");
    }
  }

  // Fluent query builder simulator
  public from(table: string) {
    const mockDb = this;
    const activeUser = mockDb.getActiveUser();
    const userId = activeUser?.id || "mock-user-id";

    // Setup default seed data
    const defaultProfiles: Profile[] = [
      {
        id: "profile-1",
        user_id: "mock-user-id",
        display_name: "Developer Champion",
        avatar_url: "https://api.dicebear.com/7.x/pixel-art/svg?seed=champion",
        personality_mode: "funny",
        alert_threshold: 50,
        created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    const defaultStats: UserStats[] = [
      {
        id: "stats-1",
        user_id: "mock-user-id",
        activity_score: 82,
        sitting_minutes: 42,
        streak: 4,
        xp: 120,
        level: 2,
        total_breaks: 15,
        created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    const defaultLogs: ActivityLog[] = [
      {
        id: "log-1",
        user_id: "mock-user-id",
        exercise_name: "10 Squats",
        duration_seconds: 30,
        xp_earned: 15,
        completed_at: new Date(Date.now() - 42 * 60000).toISOString(), // 42 minutes ago
        created_at: new Date(Date.now() - 42 * 60000).toISOString(),
      },
      {
        id: "log-2",
        user_id: "mock-user-id",
        exercise_name: "30 Second Stretch",
        duration_seconds: 30,
        xp_earned: 10,
        completed_at: new Date(Date.now() - 3 * 3600000).toISOString(), // 3 hours ago
        created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
      },
      {
        id: "log-3",
        user_id: "mock-user-id",
        exercise_name: "10 Desk Push-ups",
        duration_seconds: 30,
        xp_earned: 15,
        completed_at: new Date(Date.now() - 24 * 3600000).toISOString(), // 1 day ago
        created_at: new Date(Date.now() - 24 * 3600000).toISOString(),
      },
    ];

    const defaultGoals: FitnessGoal[] = [
      {
        id: "goal-1",
        user_id: "mock-user-id",
        title: "Daily Stand-up Break",
        goal_type: "breaks",
        target_count: 5,
        current_count: 3,
        deadline: new Date(Date.now() + 86400000).toISOString(), // tomorrow
        is_completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "goal-2",
        user_id: "mock-user-id",
        title: "Squat Champion",
        goal_type: "exercise",
        target_count: 3,
        current_count: 3,
        deadline: null,
        is_completed: true,
        created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    // Load tables dynamically seeding for the active user ID if not exist
    let list: any[] = [];
    if (table === "profiles") {
      list = mockDb.getStorage("profiles", defaultProfiles);
      if (!list.some((p) => p.user_id === userId)) {
        list.push({
          id: "profile-" + Math.random().toString(36).substring(2, 7),
          user_id: userId,
          display_name: activeUser?.user_metadata?.display_name || "Champion",
          avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${userId}`,
          personality_mode: "funny",
          alert_threshold: 50,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        mockDb.setStorage("profiles", list);
      }
    } else if (table === "user_stats") {
      list = mockDb.getStorage("user_stats", defaultStats);
      if (!list.some((s) => s.user_id === userId)) {
        list.push({
          id: "stats-" + Math.random().toString(36).substring(2, 7),
          user_id: userId,
          activity_score: 85,
          sitting_minutes: 25,
          streak: 3, // Start with streak of 3
          xp: 140,
          level: 2,
          total_breaks: 12,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        mockDb.setStorage("user_stats", list);
      }
    } else if (table === "activity_logs") {
      list = mockDb.getStorage("activity_logs", []);
      if (!list.some((l) => l.user_id === userId)) {
        const userLogs = defaultLogs.map((log) => ({
          ...log,
          user_id: userId,
          id: "log-" + Math.random().toString(36).substring(2, 7),
        }));
        list = [...userLogs];
        mockDb.setStorage("activity_logs", list);
      }
    } else if (table === "fitness_goals") {
      list = mockDb.getStorage("fitness_goals", []);
      if (!list.some((g) => g.user_id === userId)) {
        const userGoals = defaultGoals.map((goal) => ({
          ...goal,
          user_id: userId,
          id: "goal-" + Math.random().toString(36).substring(2, 7),
        }));
        list = [...userGoals];
        mockDb.setStorage("fitness_goals", list);
      }
    }

    // Save changes helper
    const saveList = (newList: any[]) => {
      mockDb.setStorage(table, newList);
    };

    // Return the query builder
    return {
      select: () => {
        let filtered = [...list];
        return {
          eq: (col: string, val: any) => {
            filtered = filtered.filter((item) => item[col] === val);
            return {
              single: async () => {
                const item = filtered[0] || null;
                return { data: item, error: item ? null : { message: "Row not found" } };
              },
              order: (sortCol: string, options?: { ascending: boolean }) => {
                const asc = options?.ascending !== false;
                filtered.sort((a, b) => {
                  if (a[sortCol] < b[sortCol]) return asc ? -1 : 1;
                  if (a[sortCol] > b[sortCol]) return asc ? 1 : -1;
                  return 0;
                });
                return {
                  limit: async (lim: number) => {
                    const sliced = filtered.slice(0, lim);
                    return { data: sliced, error: null };
                  },
                  then: async (resolve: any) => resolve({ data: filtered, error: null }),
                };
              },
              then: async (resolve: any) => resolve({ data: filtered, error: null }),
            };
          },
          order: (sortCol: string, options?: { ascending: boolean }) => {
            const asc = options?.ascending !== false;
            filtered.sort((a, b) => {
              if (a[sortCol] < b[sortCol]) return asc ? -1 : 1;
              if (a[sortCol] > b[sortCol]) return asc ? 1 : -1;
              return 0;
            });
            return {
              limit: async (lim: number) => {
                return { data: filtered.slice(0, lim), error: null };
              },
              then: async (resolve: any) => resolve({ data: filtered, error: null }),
            };
          },
          then: async (resolve: any) => resolve({ data: filtered, error: null }),
        };
      },

      insert: (record: any) => {
        const newRecord = {
          id: Math.random().toString(36).substring(2, 11),
          user_id: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          completed_at: new Date().toISOString(),
          ...record,
        };
        const updatedList = [newRecord, ...list];
        saveList(updatedList);

        return {
          select: () => ({
            single: async () => ({ data: newRecord, error: null }),
            then: async (resolve: any) => resolve({ data: [newRecord], error: null }),
          }),
          then: async (resolve: any) => resolve({ data: newRecord, error: null }),
        };
      },

      update: (updates: any) => {
        return {
          eq: (col: string, val: any) => {
            let updatedRecord: any = null;
            const updatedList = list.map((item) => {
              if (item[col] === val) {
                updatedRecord = { ...item, ...updates, updated_at: new Date().toISOString() };
                return updatedRecord;
              }
              return item;
            });
            saveList(updatedList);

            return {
              then: async (resolve: any) => resolve({ data: updatedRecord, error: null }),
            };
          },
        };
      },

      delete: () => {
        return {
          eq: (col: string, val: any) => {
            const updatedList = list.filter((item) => item[col] !== val);
            saveList(updatedList);
            return {
              then: async (resolve: any) => resolve({ data: null, error: null }),
            };
          },
        };
      },
    };
  }

  // Mock Authentication Module
  public auth = {
    getSession: async () => {
      const user = this.getActiveUser();
      return { data: { session: user ? { user } : null }, error: null };
    },

    signUp: async ({ email, display_name }: any) => {
      const newUser = {
        id: "mock-user-" + Math.random().toString(36).substring(2, 7),
        email,
        user_metadata: { display_name: display_name || "Champion" },
      };
      this.setActiveUser(newUser);

      // Trigger standard tables insertion in mock storage with explicit types
      const profiles = this.getStorage<Profile>("profiles", []);
      profiles.push({
        id: "profile-" + Math.random().toString(36).substring(2, 7),
        user_id: newUser.id,
        display_name: display_name || "Champion",
        avatar_url: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${newUser.id}`,
        personality_mode: "funny",
        alert_threshold: 50,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      this.setStorage("profiles", profiles);

      const stats = this.getStorage<UserStats>("user_stats", []);
      stats.push({
        id: "stats-" + Math.random().toString(36).substring(2, 7),
        user_id: newUser.id,
        activity_score: 100,
        sitting_minutes: 0,
        streak: 0,
        xp: 0,
        level: 1,
        total_breaks: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      this.setStorage("user_stats", stats);

      this.triggerAuthCallbacks();
      return { data: { user: newUser }, error: null };
    },

    signInWithPassword: async ({ email }: any) => {
      // Offline mode logs in immediately
      const newUser = {
        id: "mock-user-id",
        email,
        user_metadata: { display_name: "Developer Champion" },
      };
      this.setActiveUser(newUser);
      this.triggerAuthCallbacks();
      return { data: { user: newUser }, error: null };
    },

    signOut: async () => {
      this.setActiveUser(null);
      // Clean local storage mock tables to prevent cache mixing on logout
      localStorage.removeItem("unsit_mock_profiles");
      localStorage.removeItem("unsit_mock_user_stats");
      localStorage.removeItem("unsit_mock_activity_logs");
      localStorage.removeItem("unsit_mock_fitness_goals");

      this.triggerAuthCallbacks();
      return { error: null };
    },

    // Auth change callback listener
    onAuthStateChange: (callback: any) => {
      this.authCallbacks.push(callback);
      // Trigger initial call
      const user = this.getActiveUser();
      callback(user ? "SIGNED_IN" : "SIGNED_OUT", user ? { user } : null);

      return {
        data: {
          subscription: {
            unsubscribe: () => {
              this.authCallbacks = this.authCallbacks.filter((c) => c !== callback);
            },
          },
        },
      };
    },
  };

  private authCallbacks: any[] = [];
  private triggerAuthCallbacks() {
    const user = this.getActiveUser();
    this.authCallbacks.forEach((cb) => {
      cb(user ? "SIGNED_IN" : "SIGNED_OUT", user ? { user } : null);
    });
  }
}

// 3. Export Client
export const supabase = isMock
  ? (new MockDatabase() as unknown as ReturnType<typeof createClient>)
  : createClient(supabaseUrl, supabaseAnonKey);
