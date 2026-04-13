import { useState } from "react";
import { ClubData } from "@/types/club";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";

interface UpdatesPanelProps {
  data: ClubData;
}

export default function UpdatesPanel({ data }: UpdatesPanelProps) {
  const [fromDate, setFromDate] = useState<Date | undefined>();
  const [toDate, setToDate] = useState<Date | undefined>();

  const filteredEvents = data.events.filter((event) => {
    if (!fromDate && !toDate) return true;
    const eventDate = new Date(event.time);
    if (fromDate && eventDate < fromDate) return false;
    if (toDate && eventDate > toDate) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Heading 1: Choose Timeline */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Choose Timeline</h2>
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">From</p>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal gap-2 text-xs uppercase tracking-wider border-border hover:border-primary/40 hover:bg-primary/5 transition-all"
                >
                  <CalendarIcon className="w-3.5 h-3.5 text-primary" />
                  {fromDate ? format(fromDate, "MMM d, yyyy") : "From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 border-border bg-card" align="start">
                <Calendar mode="single" selected={fromDate} onSelect={setFromDate} />
              </PopoverContent>
            </Popover>
          </div>

          <span className="hidden h-10 items-center justify-center text-primary text-xs font-bold sm:flex">→</span>

          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">To</p>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal gap-2 text-xs uppercase tracking-wider border-border hover:border-primary/40 hover:bg-primary/5 transition-all"
                >
                  <CalendarIcon className="w-3.5 h-3.5 text-primary" />
                  {toDate ? format(toDate, "MMM d, yyyy") : "To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 border-border bg-card" align="start">
                <Calendar mode="single" selected={toDate} onSelect={setToDate} />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </section>

      {/* Heading 2: Events */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <CalendarIcon className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Events</h2>
        </div>
        <div className="border border-border rounded overflow-hidden glow-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 border-b border-border">
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold">Name</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold">Place</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event, i) => (
                  <TableRow key={i} className="border-b border-border/50 hover:bg-primary/5 transition-colors">
                    <TableCell className="text-xs font-medium text-foreground">{event.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{event.place}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{event.time}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8 text-xs">
                    No data available
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
