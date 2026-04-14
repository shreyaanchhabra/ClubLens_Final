import { ClubData, ClubView } from "@/types/club";
import {
  CheckCircle2,
  Circle,
  Link2,
  Mail,
  Users,
  CalendarIcon,
  ArrowRight,
  Lightbulb,
  Globe,
  GraduationCap,
} from "lucide-react";

interface RightSidebarProps {
  activeView: ClubView | null;
  currentData: ClubData | null;
  activeClub: { name: string; college: string } | null;
  resumeAnalyzed: boolean;
  onNavigate: (view: ClubView) => void;
}

function CheckItem({
  done,
  label,
  hint = false,
}: {
  done: boolean;
  label: string;
  hint?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 text-xs ${hint ? "opacity-50" : ""}`}>
      {done ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
      ) : (
        <Circle className={`w-3.5 h-3.5 shrink-0 ${hint ? "text-muted-foreground" : "text-red-400"}`} />
      )}
      <span className={done ? "text-foreground" : "text-muted-foreground"}>{label}</span>
    </div>
  );
}

function NavButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between text-xs text-muted-foreground hover:text-primary border border-border hover:border-primary/30 bg-card rounded px-3 py-2.5 transition-colors"
    >
      <span>{label}</span>
      <ArrowRight className="w-3 h-3" />
    </button>
  );
}

export default function RightSidebar({
  activeView,
  currentData,
  activeClub,
  resumeAnalyzed,
  onNavigate,
}: RightSidebarProps) {
  if (!activeView || !activeClub || !currentData) {
    return (
      <div className="space-y-3">
        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-4">
          How It Works
        </div>
        {[
          { step: "01", text: "Add a club from the sidebar (up to 10)" },
          { step: "02", text: "Hover over a club to reveal Brief, Apply, or Updates" },
          { step: "03", text: "Upload your resume in Apply for AI-powered feedback" },
        ].map(({ step, text }) => (
          <div
            key={step}
            className="flex gap-3 items-start border border-border bg-card rounded p-3 glow-border"
          >
            <span className="text-[10px] font-bold text-primary tracking-widest shrink-0 mt-0.5">
              {step}
            </span>
            <span className="text-[11px] text-muted-foreground leading-relaxed">{text}</span>
          </div>
        ))}
      </div>
    );
  }

  if (activeView === "brief") {
    return (
      <div className="space-y-5">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Quick Info
          </div>
          <div className="border border-border bg-card rounded p-3 space-y-2.5 glow-border">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <GraduationCap className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate">{currentData.college}</span>
            </div>
            {currentData.poEmail && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                <a
                  href={`mailto:${currentData.poEmail}`}
                  className="truncate hover:text-primary transition-colors"
                >
                  {currentData.poEmail}
                </a>
              </div>
            )}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>
                {currentData.people.length} contact
                {currentData.people.length !== 1 ? "s" : ""} listed
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Link2
                className={`w-3.5 h-3.5 shrink-0 ${
                  currentData.applicationLink ? "text-primary" : "text-muted-foreground"
                }`}
              />
              <span
                className={
                  currentData.applicationLink ? "text-green-500" : "text-muted-foreground"
                }
              >
                {currentData.applicationLink ? "Application link found" : "No application link"}
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Explore
          </div>
          <div className="space-y-2">
            <NavButton label="Apply" onClick={() => onNavigate("apply")} />
            <NavButton label="Updates" onClick={() => onNavigate("updates")} />
          </div>
        </div>
      </div>
    );
  }

  if (activeView === "apply") {
    return (
      <div className="space-y-5">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Pre-Flight Checklist
          </div>
          <div className="border border-border bg-card rounded p-3 space-y-2.5 glow-border">
            <CheckItem done={!!currentData.applicationLink} label="Application link found" />
            <CheckItem done={currentData.people.length > 0} label="Key contacts identified" />
            <CheckItem done={resumeAnalyzed} label="Resume analysed" hint={!resumeAnalyzed} />
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3 flex items-center gap-1.5">
            <Lightbulb className="w-3 h-3" />
            Tips
          </div>
          <div className="space-y-2">
            {[
              "Research the club's past events and projects",
              "Tailor your resume to match their mission",
              "Prepare a 30-sec personal introduction",
            ].map((tip, i) => (
              <div
                key={i}
                className="border border-border bg-card rounded px-3 py-2.5 text-[11px] text-muted-foreground leading-relaxed"
              >
                {tip}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Explore
          </div>
          <div className="space-y-2">
            <NavButton label="Brief" onClick={() => onNavigate("brief")} />
            <NavButton label="Updates" onClick={() => onNavigate("updates")} />
          </div>
        </div>
      </div>
    );
  }

  if (activeView === "updates") {
    const eventCount = currentData.events.length;
    const sources = [...new Set(currentData.events.map((e) => e.source).filter(Boolean))];

    return (
      <div className="space-y-5">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Event Summary
          </div>
          <div className="border border-border bg-card rounded p-3 space-y-2.5 glow-border">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarIcon className="w-3.5 h-3.5 text-accent shrink-0" />
              <span>
                <span className="text-foreground font-semibold">{eventCount}</span> event
                {eventCount !== 1 ? "s" : ""} found
              </span>
            </div>
            {sources.length > 0 && (
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <Globe className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <div className="flex flex-wrap gap-1">
                  {sources.map((s, i) => (
                    <span
                      key={i}
                      className="bg-muted/50 border border-border rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Explore
          </div>
          <div className="space-y-2">
            <NavButton label="Brief" onClick={() => onNavigate("brief")} />
            <NavButton label="Apply" onClick={() => onNavigate("apply")} />
          </div>
        </div>
      </div>
    );
  }

  return null;
}
