
import { useEffect, useMemo, useState } from "react";
import {
  Trophy,
  CalendarRange,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { format, subDays } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import api from "../api/axios.js";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { weekKeysFor, streakFromKeys } from "../utils/dateHelpers.js";
import { useTheme } from "../context/ThemeContext.jsx";

const PIE_COLORS = [
  "#f59e0b",
  "#fb923c",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#14b8a6",
];

export default function Insights() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const grid = isDark
    ? "rgba(255,255,255,0.08)"
    : "rgba(15,15,27,0.08)";

  const tick = isDark ? "#8a8aa0" : "#6b6b78";

  const tooltipStyle = {
    background: isDark
      ? "rgba(20,20,36,0.95)"
      : "rgba(255,255,255,0.95)",
    border: `1px solid ${grid}`,
    borderRadius: 12,
    fontSize: 12,
    color: isDark ? "#ebebf5" : "#13131b",
    backdropFilter: "blur(12px)",
  };

  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const thisWeek = useMemo(() => weekKeysFor(new Date()), []);

  const lastWeek = useMemo(
    () => weekKeysFor(subDays(new Date(), 7)),
    []
  );

  // Fetch habits and completion logs
  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true);
        setError("");

        const start = lastWeek[0].key;
        const end = thisWeek[6].key;

        const [habitsRes, logsRes] = await Promise.all([
          api.get("/habits"),
          api.get("/logs/range", {
            params: { start, end },
          }),
        ]);

        setHabits(Array.isArray(habitsRes.data) ? habitsRes.data : []);
        setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      } catch (err) {
        console.error("Failed to load insights:", err);
        setError("Unable to load insights. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchInsights();
  }, []);

  // Separate current week and previous week logs
  const thisWeekKeys = useMemo(
    () => new Set(thisWeek.map((day) => day.key)),
    [thisWeek]
  );

  const thisWeekLogs = useMemo(
    () => logs.filter((log) => thisWeekKeys.has(log.completedDate)),
    [logs, thisWeekKeys]
  );

  const lastWeekLogs = useMemo(
    () => logs.filter((log) => !thisWeekKeys.has(log.completedDate)),
    [logs, thisWeekKeys]
  );

  // Summary calculations
  const activeHabits = habits.filter((habit) => !habit.isArchived);

  const totalSlots = activeHabits.length * 7;
  const totalDone = thisWeekLogs.length;
  const totalLast = lastWeekLogs.length;

  const completionRate = totalSlots
    ? Math.min(100, Math.round((totalDone / totalSlots) * 100))
    : 0;

  const delta = totalDone - totalLast;

  const deltaPct = totalLast
    ? Math.round(((totalDone - totalLast) / totalLast) * 100)
    : totalDone > 0
      ? 100
      : 0;

  // Daily completion chart
  const dailyData = thisWeek.map((day) => {
    const count = thisWeekLogs.filter(
      (log) => log.completedDate === day.key
    ).length;

    return {
      label: day.label,
      count,
    };
  });

  // This week vs last week chart
  const compareData = thisWeek.map((day, index) => {
    const thisCount = thisWeekLogs.filter(
      (log) => log.completedDate === day.key
    ).length;

    const lastCount = lastWeekLogs.filter(
      (log) => log.completedDate === lastWeek[index].key
    ).length;

    return {
      label: day.label,
      "This week": thisCount,
      "Last week": lastCount,
    };
  });

  const bestDay = [...dailyData].sort(
    (a, b) => b.count - a.count
  )[0];

  // Per-habit performance
  const perHabit = useMemo(() => {
    return activeHabits
      .map((habit) => {
        const done = thisWeekLogs.filter(
          (log) => String(log.habitId) === String(habit._id)
        ).length;

        const target = habit.targetDays || 7;

        return {
          habit,
          done,
          target,
          pct: Math.min(
            100,
            Math.round((done / Math.max(1, target)) * 100)
          ),
        };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [habits, thisWeekLogs]);

  const topHabit = perHabit[0];

  // Category-wise completion
  const categoryData = useMemo(() => {
    const habitCategories = {};

    for (const habit of habits) {
      habitCategories[habit._id] = habit.category;
    }

    const counts = {};

    for (const log of thisWeekLogs) {
      const category = habitCategories[log.habitId];

      if (!category) continue;

      counts[category] = (counts[category] || 0) + 1;
    }

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [habits, thisWeekLogs]);

  // Streak overview
  const streakBoard = useMemo(() => {
    const result = {};

    for (const habit of activeHabits) {
      const keys = logs
        .filter(
          (log) => String(log.habitId) === String(habit._id)
        )
        .map((log) => log.completedDate)
        .sort()
        .reverse();

      result[habit._id] = streakFromKeys(keys);
    }

    return result;
  }, [habits, logs]);

  const activeStreaks = Object.values(streakBoard).filter(
    (streak) => streak.current > 0
  ).length;

  if (loading) {
    return <LoadingSpinner full />;
  }

  if (error) {
    return (
      <div className="card p-6 text-center space-y-3">
        <p className="text-sm text-muted">{error}</p>
        <button
          className="btn-primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  const DeltaPill = () => {
    const Icon =
      delta > 0
        ? TrendingUp
        : delta < 0
          ? TrendingDown
          : Minus;

    const color =
      delta > 0
        ? "text-emerald-500 bg-emerald-500/10"
        : delta < 0
          ? "text-rose-500 bg-rose-500/10"
          : "text-faint bg-[var(--chip-bg)]";

    const label =
      delta === 0
        ? "no change"
        : `${delta > 0 ? "+" : ""}${delta} (${
            deltaPct > 0 ? "+" : ""
          }${deltaPct}%)`;

    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${color}`}
      >
        <Icon size={12} />
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Page heading */}
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
          Weekly insights
        </h1>

        <p className="text-sm text-muted mt-1 inline-flex items-center gap-2">
          <CalendarRange size={14} />
          {format(thisWeek[0].date, "MMM d")} —{" "}
          {format(thisWeek[6].date, "MMM d, yyyy")}
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Activity size={14} />
            Completions
          </div>

          <div className="mt-1 flex items-baseline gap-2">
            <div className="text-2xl font-semibold">
              {totalDone}
            </div>
            <DeltaPill />
          </div>

          <div className="text-xs text-muted mt-0.5">
            vs last week
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <TrendingUp size={14} />
            Completion rate
          </div>

          <div className="text-2xl font-semibold mt-1">
            {completionRate}%
          </div>

          <div className="text-xs text-muted mt-0.5">
            {totalDone}/{totalSlots} slots
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <CalendarRange size={14} />
            Best day
          </div>

          <div className="text-2xl font-semibold mt-1">
            {bestDay?.count ? bestDay.label : "—"}
          </div>

          <div className="text-xs text-muted mt-0.5">
            {bestDay?.count
              ? `${bestDay.count} completions`
              : "No data yet"}
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Trophy size={14} />
            Top habit
          </div>

          <div className="mt-1 truncate flex items-center gap-1.5">
            {topHabit?.done > 0 ? (
              <>
                <span className="text-xl">
                  {topHabit.habit.icon || "🎯"}
                </span>
                <span className="font-medium truncate">
                  {topHabit.habit.name}
                </span>
              </>
            ) : (
              <span className="font-medium">—</span>
            )}
          </div>

          <div className="text-xs text-muted mt-0.5">
            {topHabit?.done > 0
              ? `${topHabit.done}/${topHabit.target} this week`
              : "No completions"}
          </div>
        </div>
      </div>

      {/* Charts row 1 */}
      <div className="grid lg:grid-cols-2 gap-5">

        {/* Completions by day */}
        <div className="card p-5">
          <div className="text-sm font-medium mb-3">
            Completions by day
          </div>

          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={dailyData}>
                <defs>
                  <linearGradient
                    id="day-bar"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#fcd34d" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={grid}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: tick }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{ fontSize: 12, fill: tick }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <Tooltip contentStyle={tooltipStyle} />

                <Bar
                  dataKey="count"
                  fill="url(#day-bar)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Week comparison */}
        <div className="card p-5">
          <div className="text-sm font-medium mb-3">
            This week vs last week
          </div>

          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={compareData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={grid}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: tick }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{ fontSize: 12, fill: tick }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <Tooltip contentStyle={tooltipStyle} />

                <Legend
                  wrapperStyle={{ fontSize: 12, color: tick }}
                  iconType="circle"
                  iconSize={8}
                />

                <Bar
                  dataKey="Last week"
                  fill="#cbd5e1"
                  radius={[4, 4, 0, 0]}
                />

                <Bar
                  dataKey="This week"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid lg:grid-cols-[1fr_1.4fr] gap-5">

        {/* Category chart */}
        <div className="card p-5">
          <div className="text-sm font-medium mb-3">
            Completions by category
          </div>

          {!categoryData.length ? (
            <div className="text-sm text-muted py-10 text-center">
              No completions yet this week.
            </div>
          ) : (
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke={
                      isDark
                        ? "rgba(255,255,255,0.06)"
                        : "#ffffff"
                    }
                    strokeWidth={2}
                  >
                    {categoryData.map((_, index) => (
                      <Cell
                        key={index}
                        fill={
                          PIE_COLORS[index % PIE_COLORS.length]
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip contentStyle={tooltipStyle} />

                  <Legend
                    wrapperStyle={{ fontSize: 12, color: tick }}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Habit performance */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-medium">
              Habit performance
            </div>

            <div className="text-xs text-muted">
              vs target this week
            </div>
          </div>

          {!perHabit.length ? (
            <div className="text-sm text-muted py-10 text-center">
              No active habits.
            </div>
          ) : (
            <div className="space-y-3">
              {perHabit.map(
                ({ habit, done, target, pct }) => (
                  <div key={habit._id}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">
                          {habit.icon || "🎯"}
                        </span>

                        <span className="truncate">
                          {habit.name}
                        </span>
                      </div>

                      <span className="text-muted text-xs">
                        {done}/{target} · {pct}%
                      </span>
                    </div>

                    <div
                      className="h-2 rounded-full overflow-hidden"
                      style={{
                        background: "var(--chip-bg)",
                      }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          background: habit.color || "#f59e0b",
                        }}
                      />
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Active streaks */}
      {activeHabits.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-medium">
              Active streaks
            </div>

            <div className="text-xs text-muted">
              {activeStreaks} of {activeHabits.length}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {activeHabits.map((habit) => {
              const streak = streakBoard[habit._id];
              const current = streak?.current || 0;

              return (
                <div
                  key={habit._id}
                  className="rounded-xl glass p-3 flex items-center gap-3"
                >
                  <span
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                    style={{
                      background: `${habit.color || "#f59e0b"}26`,
                      color: habit.color || "#f59e0b",
                    }}
                  >
                    {habit.icon || "🎯"}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="text-sm truncate">
                      {habit.name}
                    </div>

                    <div
                      className={`text-xs font-medium ${
                        current > 0
                          ? "text-orange-500"
                          : "text-faint"
                      }`}
                    >
                      🔥 {current} day
                      {current === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
