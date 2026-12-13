
import { useEffect, useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import api from "../api/axios.js";
import HabitStatsCard from "../components/HabitStatsCard.jsx";
import WeeklyBarChart from "../components/WeeklyBarChart.jsx";
import MonthlyBarChart from "../components/MonthlyBarChart.jsx";
import CategoryPieChart from "../components/CategoryPieChart.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { Trophy, Flame, TrendingDown } from "lucide-react";

export default function Stats() {
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStats = async () => {
      try {
        const end = new Date();
        const start = subDays(end, 29);

        const [habitsRes, logsRes] = await Promise.all([
          api.get("/habits"),
          api.get("/logs/range", {
            params: {
              start: format(start, "yyyy-MM-dd"),
              end: format(end, "yyyy-MM-dd"),
            },
          }),
        ]);

        setHabits(habitsRes.data || []);
        setLogs(logsRes.data || []);
      } catch (err) {
        console.error("Statistics loading failed:", err);
        setError("Unable to load statistics. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const activeHabits = habits.filter((h) => !h.isArchived);

  const stats = useMemo(() => {
    return activeHabits.map((habit) => {
      const completed = logs.filter(
        (log) => String(log.habitId || log.habit) === String(habit._id)
      );

      const dates = [...new Set(completed.map((log) => log.completedDate))].sort();

      let currentStreak = 0;
      let longestStreak = 0;
      let streak = 0;
      let previous = null;

      dates.forEach((date) => {
        const current = new Date(`${date}T00:00:00`);
        if (previous) {
          const difference = Math.round(
            (current - previous) / 86400000
          );
          streak = difference === 1 ? streak + 1 : 1;
        } else {
          streak = 1;
        }
        longestStreak = Math.max(longestStreak, streak);
        previous = current;
      });

      const today = format(new Date(), "yyyy-MM-dd");
      const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

      if (dates.includes(today) || dates.includes(yesterday)) {
        currentStreak = 1;
        for (let i = 1; i < dates.length; i++) {
          const a = new Date(`${dates[i - 1]}T00:00:00`);
          const b = new Date(`${dates[i]}T00:00:00`);
          if (Math.round((b - a) / 86400000) === 1) currentStreak++;
          else currentStreak = 1;
        }
      }

      return {
        habitId: habit._id,
        name: habit.name,
        icon: habit.icon || "🎯",
        color: habit.color || "#6366f1",
        category: habit.category || "Personal",
        currentStreak,
        longestStreak,
        completions30d: completed.length,
      };
    });
  }, [activeHabits, logs]);

  const weekly = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = subDays(new Date(), 6 - index);
      const key = format(date, "yyyy-MM-dd");

      return {
        label: format(date, "EEE"),
        count: logs.filter((l) => l.completedDate === key).length,
      };
    });
  }, [logs]);

  const monthly = useMemo(() => {
    return Array.from({ length: 30 }, (_, index) => {
      const date = subDays(new Date(), 29 - index);
      const key = format(date, "yyyy-MM-dd");

      return {
        label: format(date, "MMM d"),
        count: logs.filter((l) => l.completedDate === key).length,
      };
    });
  }, [logs]);

  const categoryData = useMemo(() => {
    const counts = {};
    logs.forEach((log) => {
      const habit = activeHabits.find(
        (h) => String(h._id) === String(log.habitId || log.habit)
      );
      if (habit) {
        const category = habit.category || "Personal";
        counts[category] = (counts[category] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [logs, activeHabits]);

  if (loading) return <LoadingSpinner full />;

  if (error) {
    return (
      <div className="card p-8 text-center">
        <p className="text-rose-500">{error}</p>
      </div>
    );
  }

  const best = [...stats].sort(
    (a, b) => b.currentStreak - a.currentStreak
  )[0];

  const longest = [...stats].sort(
    (a, b) => b.longestStreak - a.longestStreak
  )[0];

  const worst = [...stats]
    .filter((s) => s.completions30d < 30)
    .sort((a, b) => a.completions30d - b.completions30d)[0];

  const sorted = [...stats].sort(
    (a, b) => b.completions30d - a.completions30d
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
          Statistics
        </h1>
        <p className="text-sm text-muted mt-0.5">
          Insights from your habit data.
        </p>
      </div>

      {stats.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="text-5xl mb-3">📊</div>
          <div className="font-medium">No data yet</div>
          <div className="text-sm text-muted mt-1">
            Create a habit and check it off to unlock statistics.
          </div>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-4">
            {best && (
              <div className="card p-5">
                <div className="text-xs font-semibold uppercase text-emerald-500">
                  <Flame size={14} className="inline mr-2" />
                  Best streak
                </div>
                <div className="mt-2 text-xl font-semibold">
                  {best.icon} {best.name}
                </div>
                <div className="text-sm text-muted">
                  {best.currentStreak} days running
                </div>
              </div>
            )}

            {longest && (
              <div className="card p-5">
                <div className="text-xs font-semibold uppercase text-amber-500">
                  <Trophy size={14} className="inline mr-2" />
                  Longest ever
                </div>
                <div className="mt-2 text-xl font-semibold">
                  {longest.icon} {longest.name}
                </div>
                <div className="text-sm text-muted">
                  {longest.longestStreak} day record
                </div>
              </div>
            )}

            {worst && (
              <div className="card p-5">
                <div className="text-xs font-semibold uppercase text-rose-500">
                  <TrendingDown size={14} className="inline mr-2" />
                  Needs attention
                </div>
                <div className="mt-2 text-xl font-semibold">
                  {worst.icon} {worst.name}
                </div>
                <div className="text-sm text-muted">
                  {worst.completions30d}/30 completions
                </div>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <WeeklyBarChart data={weekly} title="Completions — last 7 days" />
            <MonthlyBarChart data={monthly} />
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <CategoryPieChart data={categoryData} />

            <div className="card p-5">
              <div className="text-sm font-medium mb-3">
                Top habits by completion (30d)
              </div>
              <div className="space-y-3">
                {sorted.map((s) => {
                  const pct = Math.round(
                    (s.completions30d / 30) * 100
                  );

                  return (
                    <div key={s.habitId}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{s.icon} {s.name}</span>
                        <span className="text-muted text-xs">
                          {s.completions30d}/30 · {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden bg-[var(--chip-bg)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: s.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">All habits</div>
            {stats.map((s) => (
              <HabitStatsCard key={s.habitId} stat={s} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
