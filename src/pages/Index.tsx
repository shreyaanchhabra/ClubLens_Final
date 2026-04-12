import { useState } from "react";
import ClubSidebar from "@/components/ClubSidebar";
import BriefPanel from "@/components/BriefPanel";
import ApplyPanel from "@/components/ApplyPanel";
import UpdatesPanel from "@/components/UpdatesPanel";
import { ClubView, ClubData } from "@/types/club";
import { getClubData } from "@/data/sampleClubs";
import { Telescope } from "lucide-react";

interface Club {
  name: string;
  college: string;
}

export default function Index() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [activeView, setActiveView] = useState<ClubView | null>(null);
  const [clubDataCache, setClubDataCache] = useState<Record<string, ClubData>>({});

  const handleAddClub = (name: string, college: string) => {
    if (clubs.length >= 10) return;
    if (clubs.some((c) => c.name === name && c.college === college)) return;
    setClubs([...clubs, { name, college }]);
  };

  const handleRemoveClub = (index: number) => {
    const removed = clubs[index];
    const next = clubs.filter((_, i) => i !== index);
    setClubs(next);
    if (activeClub?.name === removed.name && activeClub?.college === removed.college) {
      setActiveClub(null);
      setActiveView(null);
    }
  };

  const handleSelectView = (club: Club, view: ClubView) => {
    setActiveClub(club);
    setActiveView(view);

    const key = `${club.name}|${club.college}`;
    if (!clubDataCache[key]) {
      const data = getClubData(club.name, club.college);
      if (data) {
        setClubDataCache((prev) => ({ ...prev, [key]: data }));
      }
    }
  };

  const currentData = activeClub ? clubDataCache[`${activeClub.name}|${activeClub.college}`] : null;

  return (
    <div className="flex min-h-screen">
      <ClubSidebar
        clubs={clubs}
        onAddClub={handleAddClub}
        onRemoveClub={handleRemoveClub}
        onSelectView={handleSelectView}
        activeClub={activeClub}
      />

      {/* Right panel */}
      <main className="flex-1 min-h-screen">
        {/* Header */}
        <header className="border-b px-8 py-5">
          <h1 className="text-2xl font-bold text-foreground">
            Welcome to <span className="text-primary">ClubLens</span>!
          </h1>
        </header>

        <div className="p-8 max-w-3xl">
          {!activeView || !activeClub ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mb-5">
                <Telescope className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-lg font-semibold text-foreground mb-2">Get started by adding clubs you like!</h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                Click "Add" in the sidebar to add up to 10 clubs. Hover over any club to see Brief, Apply, or Updates.
              </p>
            </div>
          ) : !currentData ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-muted-foreground">No data available for <strong>{activeClub.name}</strong> at <strong>{activeClub.college}</strong>.</p>
              <p className="text-xs text-muted-foreground mt-1">Try adding "TQT" at "MIT" or "CSES" at "Stanford" for sample data.</p>
            </div>
          ) : (
            <div className="animate-in fade-in duration-200">
              <div className="mb-6">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{activeClub.name} · {activeClub.college}</span>
                <h2 className="text-lg font-semibold capitalize text-foreground mt-1">{activeView}</h2>
              </div>
              {activeView === "brief" && <BriefPanel data={currentData} />}
              {activeView === "apply" && <ApplyPanel data={currentData} />}
              {activeView === "updates" && <UpdatesPanel data={currentData} />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
