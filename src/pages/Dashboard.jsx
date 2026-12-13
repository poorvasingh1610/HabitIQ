
import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { format } from "date-fns";

import api from "../api/axios.js";
import Modal from "../components/Modal.jsx";
import HabitForm from "../components/HabitForm.jsx";
import TodayHabitCard from "../components/TodayHabitCard.jsx";
import ProgressRing from "../components/ProgressRing.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();

  const [habits, setHabits] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadHabits = async () => {
    try {
      const res = await api.get("/habits");
      setHabits(res.data || []);
    } catch (error) {
      console.error("Failed to load dashboard habits:", error);
      setHabits([]);
    } finally {
      setLoading(false);
    }
  };

  const loadTodayLogs = async () => {
    try {
      const res = await api.get("/logs/today");
      setTodayLogs(res.data || []);
    } catch (error) {
      console.error("Failed to load today logs:", error);
      setTodayLogs([]);
    }
  };

  const completedToday = useMemo(
    () => new Set(todayLogs.map((log) => String(log.habit || log.habitId))),
    [todayLogs]
  );

  const activeHabits = useMemo(
    () => habits.filter((habit) => !habit.isArchived),
    [habits]
  );

  const todayProgress = activeHabits.length
    ? Math.round((completedToday.size / activeHabits.length) * 100)
    : 0;

  const toggle = async (habit) => {
    const isCompleted = completedToday.has(String(habit._id));
    const today = format(new Date(), "yyyy-MM-dd");

    if (isCompleted) {
      try {
        await api.delete("/logs", {
          data: { habitId: habit._id, date: today },
        });

        setTodayLogs((logs) =>
          logs.filter(
            (log) =>
              String(log.habit || log.habitId) !== String(habit._id)
          )
        );
      } catch (error) {
        console.error("Failed to uncomplete habit:", error);
        alert(error.response?.data?.message || "Could not update completion.");
      }
    } else {
      try {
        const res = await api.post("/logs", {
          habitId: habit._id,
          date: today,
        });

        setTodayLogs((logs) => [...logs, res.data]);
      } catch (error) {
        console.error("Failed to complete habit:", error);
        alert(error.response?.data?.message || "Could not mark complete.");
      }
    }
  };

  useEffect(() => {
    loadHabits();
    loadTodayLogs();
  }, []);

  const saveHabit = async (data) => {
    setSubmitting(true);

    try {
      if (editing) {
        const res = await api.put(`/habits/${editing._id}`, data);

        setHabits((previous) =>
          previous.map((habit) =>
            habit._id === editing._id ? res.data : habit
          )
        );
      } else {
        const res = await api.post("/habits", data);
        setHabits((previous) => [...previous, res.data]);
      }

      setFormOpen(false);
      setEditing(null);
    } catch (error) {
      console.error("Failed to save habit:", error);
      alert(error.response?.data?.message || "Could not save habit.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteHabit = async (habit) => {
    try {
      await api.delete(`/habits/${habit._id}`);

      setHabits((previous) =>
        previous.filter((item) => item._id !== habit._id)
      );

      setTodayLogs((previous) =>
        previous.filter(
          (log) =>
            String(log.habit || log.habitId) !== String(habit._id)
        )
      );

      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete habit:", error);
      alert("Could not delete habit.");
    }
  };

  const archiveHabit = async (habit) => {
    try {
      const res = await api.put(`/habits/${habit._id}`, {
        isArchived: !habit.isArchived,
      });

      setHabits((previous) =>
        previous.map((item) =>
          item._id === habit._id ? res.data : item
        )
      );
    } catch (error) {
      console.error("Failed to archive habit:", error);
      alert("Could not update habit.");
    }
  };

  if (loading) return <LoadingSpinner full />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Hey {user?.name?.split(" ")[0]} 👋
          </h1>

          <p className="text-sm text-muted mt-0.5">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <button
          className="btn-primary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={14} />
          New habit
        </button>
      </div>

      {/* Today's progress */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-sm font-medium">Today's habits</div>
            <div className="text-xs text-muted">
              {completedToday.size} of {activeHabits.length} complete
            </div>
          </div>

          <ProgressRing value={todayProgress} size={52} stroke={5} />
        </div>

        {activeHabits.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-5xl mb-3">🎯</div>

            <div className="font-medium">
              Let's build your first habit
            </div>

            <div className="text-sm text-muted mt-1">
              Start small — something you can do in under 5 minutes.
            </div>

            <button
              className="btn-primary mt-4"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={14} />
              Create habit
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {activeHabits.map((habit) => (
              <TodayHabitCard
                key={habit._id}
                habit={habit}
                completed={completedToday.has(String(habit._id))}
                streak={0}
                onToggle={() => toggle(habit)}
                onEdit={() => {
                  setEditing(habit);
                  setFormOpen(true);
                }}
                onArchive={() => archiveHabit(habit)}
                onDelete={() => setDeleteTarget(habit)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit habit" : "New habit"}
      >
        <HabitForm
          initial={editing}
          submitting={submitting}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={saveHabit}
        />
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete habit?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-soft">
          This will permanently delete <b>{deleteTarget?.name}</b>.
          This can't be undone.
        </p>

        <div className="flex justify-end gap-2 mt-5">
          <button
            className="btn-secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>

          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 px-4 py-2.5 text-sm font-medium text-white"
            onClick={() => deleteHabit(deleteTarget)}
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
