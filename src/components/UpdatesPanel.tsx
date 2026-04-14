import { ClubData } from "@/types/club";
import { CalendarIcon, Globe, ExternalLink } from "lucide-react";

interface UpdatesPanelProps {
  data: ClubData;
}

export default function UpdatesPanel({ data }: UpdatesPanelProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <CalendarIcon className="w-4 h-4 text-accent" />
        <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">What's Happening</h2>
      </div>

      {(data.events ?? []).length > 0 ? (
        <div className="space-y-4">
          {(data.events ?? []).map((event, i) => (
            <div
              key={i}
              className="border border-border bg-card rounded-lg p-5 glow-border hover:border-primary/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <h3 className="text-sm font-bold text-foreground leading-snug">{event.name}</h3>
              </div>

              {event.description && (
                <p className="text-xs text-muted-foreground leading-relaxed mb-3">{event.description}</p>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground uppercase tracking-[0.12em]">
                  <Globe className="w-3 h-3" />
                  <span>{event.source}</span>
                </div>
                {event.link && (
                  <a
                    href={event.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[10px] text-primary hover:underline uppercase tracking-[0.12em] font-semibold"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Event Link
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-border bg-card rounded-lg p-8 text-center glow-border">
          <p className="text-xs text-muted-foreground">Nothing to show yet</p>
        </div>
      )}
    </div>
  );
}
