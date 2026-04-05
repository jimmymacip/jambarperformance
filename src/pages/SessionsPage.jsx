import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/AuthContext";
import { ClipboardList, LogOut, ChevronRight, Loader2 } from "lucide-react";

export default function SessionsPage() {
  const { user, signOut } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSessions() {
      // Get sessions the user is a participant of
      const { data: participations } = await supabase
        .from("session_participants")
        .select("session_id")
        .eq("user_id", user.id);

      if (participations && participations.length > 0) {
        const sessionIds = participations.map((p) => p.session_id);
        const { data: sessionData } = await supabase
          .from("sessions")
          .select("*")
          .in("id", sessionIds)
          .order("created_at", { ascending: false });

        setSessions(sessionData || []);
      }

      // Also get sessions the user created
      const { data: ownedSessions } = await supabase
        .from("sessions")
        .select("*")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false });

      if (ownedSessions) {
        setSessions((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const newSessions = ownedSessions.filter(
            (s) => !existingIds.has(s.id)
          );
          return [...prev, ...newSessions].sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at)
          );
        });
      }

      setLoading(false);
    }

    if (user) loadSessions();
  }, [user]);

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
                Jambar Performance
              </h1>
              <p className="text-xs text-gray-500">Your sessions</p>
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

      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-amber-500" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-sm mb-1">No sessions yet.</p>
            <p className="text-gray-400 text-xs">
              You will see sessions here once you have been added as a
              participant.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <Link
                key={session.id}
                to={`/session/${session.id}`}
                className="block bg-white rounded-xl shadow-sm border border-gray-200 px-5 py-4 hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-medium text-gray-800">
                      {session.title}
                    </h2>
                    {session.description && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {session.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(session.created_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-gray-300 group-hover:text-amber-500 transition-colors"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
