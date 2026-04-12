import { useState } from "react";
import { User, Plus, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClubView } from "@/types/club";

interface Club {
  name: string;
  college: string;
}

interface ClubSidebarProps {
  clubs: Club[];
  onAddClub: (name: string, college: string) => void;
  onRemoveClub: (index: number) => void;
  onSelectView: (club: Club, view: ClubView) => void;
  activeClub: Club | null;
}

export default function ClubSidebar({ clubs, onAddClub, onRemoveClub, onSelectView, activeClub }: ClubSidebarProps) {
  const [adding, setAdding] = useState(false);
  const [clubName, setClubName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const handleAdd = () => {
    if (clubName.trim() && collegeName.trim() && clubs.length < 10) {
      onAddClub(clubName.trim(), collegeName.trim());
      setClubName("");
      setCollegeName("");
      setAdding(false);
    }
  };

  return (
    <aside className="w-72 min-h-screen bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border">
      {/* User section */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-sidebar-muted flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <span className="font-semibold text-sm">User</span>
        </div>
      </div>

      {/* Clubs section */}
      <div className="flex-1 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider opacity-60">
            Clubs <span className="ml-1 text-[10px]">({clubs.length}/10)</span>
          </h2>
          {clubs.length < 10 && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-sidebar-foreground hover:bg-sidebar-muted"
              onClick={() => setAdding(true)}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add
            </Button>
          )}
        </div>

        {adding && (
          <div className="bg-sidebar-muted rounded-lg p-3 flex flex-col gap-2 animate-in fade-in">
            <Input
              placeholder="Club name"
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              className="h-8 text-xs bg-sidebar border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/40"
            />
            <Input
              placeholder="College name"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="h-8 text-xs bg-sidebar border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/40"
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            />
            <div className="flex gap-2">
              <Button size="sm" className="h-7 text-xs flex-1" onClick={handleAdd}>Add</Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs text-sidebar-foreground hover:bg-sidebar-muted" onClick={() => setAdding(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Club list */}
        <div className="flex flex-col gap-1">
          {clubs.map((club, i) => {
            const isActive = activeClub?.name === club.name && activeClub?.college === club.college;
            return (
              <div
                key={`${club.name}-${club.college}`}
                className="relative"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <div className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors ${isActive ? "bg-sidebar-accent/20" : "hover:bg-sidebar-muted"}`}>
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold ${isActive ? "border-sidebar-accent text-sidebar-accent" : "border-sidebar-foreground/30"}`}>
                    {club.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{club.name}</p>
                    <p className="text-[10px] opacity-50 truncate">{club.college}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); onRemoveClub(i); }}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                    title="Remove"
                  >
                    <X className="w-3.5 h-3.5 opacity-40 hover:opacity-100" />
                  </button>
                </div>

                {/* Hover popup with 3 options */}
                {hoveredIndex === i && (
                  <div className="absolute left-full top-0 ml-2 z-50 bg-popover text-popover-foreground border rounded-lg shadow-lg py-1 w-32 animate-in fade-in slide-in-from-left-2 duration-150">
                    {(["brief", "apply", "updates"] as ClubView[]).map((view) => (
                      <button
                        key={view}
                        onClick={() => onSelectView(club, view)}
                        className="w-full text-left px-3 py-1.5 text-sm capitalize hover:bg-accent transition-colors flex items-center justify-between"
                      >
                        {view}
                        <ChevronRight className="w-3 h-3 opacity-40" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
