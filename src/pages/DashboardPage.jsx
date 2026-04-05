import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import {
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  ClipboardList,
  Send,
  LogOut,
  Loader2,
} from "lucide-react";

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function NoteCard({ note, onDelete }) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 p-4 shadow-sm group">
      <div className="flex items-start justify-between gap-3">
        <p className="text-gray-700 text-sm leading-relaxed flex-1">
          {note.text}
        </p>
        <button
          onClick={() => onDelete(note.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-400 mt-0.5"
          title="Remove note"
        >
          <Trash2 size={14} />
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-2">{formatDate(note.created_at)}</p>
    </div>
  );
}

function ActionPointCard({ point, observations, onAddNote, onDeleteNote }) {
  const [expanded, setExpanded] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || submitting) return;
    setSubmitting(true);
    await onAddNote(point.id, noteText.trim());
    setNoteText("");
    setSubmitting(false);
    if (textareaRef.current) textareaRef.current.focus();
  };

  const noteCount = observations.length;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-5 py-4 flex items-center gap-3 hover:bg-gray-50 transition-colors"
      >
        <div
          className={`w-2 h-2 rounded-full flex-shrink-0 ${
            noteCount > 0 ? "bg-emerald-400" : "bg-gray-300"
          }`}
        />
        <span className="text-gray-800 font-medium flex-1 text-sm">
          {point.text}
        </span>
        <span className="text-xs text-gray-400 mr-2">
          {noteCount} {noteCount === 1 ? "note" : "notes"}
        </span>
        {expanded ? (
          <ChevronUp size={16} className="text-gray-400" />
        ) : (
          <ChevronDown size={16} className="text-gray-400" />
        )}
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-gray-100">
          {noteCount > 0 && (
            <div className="mt-4 space-y-3">
              {observations
                .slice()
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onDelete={(noteId) => onDeleteNote(noteId)}
                  />
                ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4">
            <div className="flex gap-2 items-end">
              <textarea
                ref={textareaRef}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="What did you notice or learn?"
                rows={2}
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:border-transparent resize-none placeholder-gray-400"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    handleSubmit(e);
                  }
                }}
              />
              <button
                type="submit"
                disabled={!noteText.trim() || submitting}
                className="bg-amber-500 hover:bg-amber-600 disabled:bg-gray-200 disabled:cursor-not-allowed text-white rounded-lg p-2.5 transition-colors"
                title="Add observation"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">
              Press Ctrl+Enter to submit
            </p>
          </form>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { sessionId } = useParams();
  const { user, signOut } = useAuth();
  const [session, setSession] = useState(null);
  const [actionPoints, setActionPoints] = useState([]);
  const [observations, setObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch session, action points, and user's observations
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);

      // Fetch session
      const { data: sessionData, error: sessionErr } = await supabase
        .from("sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (sessionErr) {
        setError("Could not load this session. You may not have access.");
        setLoading(false);
        return;
      }
      setSession(sessionData);

      // Fetch action points
      const { data: apData } = await supabase
        .from("action_points")
        .select("*")
        .eq("session_id", sessionId)
        .order("sort_order", { ascending: true });

      setActionPoints(apData || []);

      // Fetch user's observations for this session's action points
      if (apData && apData.length > 0) {
        const apIds = apData.map((ap) => ap.id);
        const { data: obsData } = await supabase
          .from("observations")
          .select("*")
          .in("action_point_id", apIds);

        setObservations(obsData || []);
      }

      setLoading(false);
    }

    if (user && sessionId) loadData();
  }, [user, sessionId]);

  const addObservation = async (actionPointId, text) => {
    const { data, error: insertErr } = await supabase
      .from("observations")
      .insert({
        action_point_id: actionPointId,
        user_id: user.id,
        text,
      })
      .select()
      .single();

    if (!insertErr && data) {
      setObservations((prev) => [...prev, data]);
    }
  };

  const deleteObservation = async (observationId) => {
    await supabase.from("observations").delete().eq("id", observationId);
    setObservations((prev) => prev.filter((o) => o.id !== observationId));
  };

  const totalNotes = observations.length;
  const activePoints = actionPoints.filter((ap) =>
    observations.some((o) => o.action_point_id === ap.id)
  ).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-amber-50 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-amber-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-amber-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={signOut}
            className="text-sm text-amber-600 hover:text-amber-700"
          >
            Sign out and try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-amber-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 p-2 rounded-lg">
              <ClipboardList size={20} className="text-amber-600" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">
                {session?.title || "Session Follow-Up"}
              </h1>
              {session?.description && (
                <p className="text-xs text-gray-500 mt-0.5">
                  {session.description}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={signOut}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="max-w-2xl mx-auto px-4 py-4">
        <div className="flex gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Action points</span>
            <span className="font-medium text-gray-700">
              {actionPoints.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">With notes</span>
            <span className="font-medium text-emerald-600">{activePoints}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">Total observations</span>
            <span className="font-medium text-gray-700">{totalNotes}</span>
          </div>
        </div>
      </div>

      {/* Action points list */}
      <div className="max-w-2xl mx-auto px-4 pb-12">
        <div className="space-y-3">
          {actionPoints.map((point) => (
            <ActionPointCard
              key={point.id}
              point={point}
              observations={observations.filter(
                (o) => o.action_point_id === point.id
              )}
              onAddNote={addObservation}
              onDeleteNote={deleteObservation}
            />
          ))}
          {actionPoints.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              No action points have been added to this session yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
