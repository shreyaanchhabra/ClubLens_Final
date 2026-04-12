import { useState } from "react";
import { ClubData, ClubEvent } from "@/types/club";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarIcon } from "lucide-react";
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
      <section>
        <h2 className="text-xl font-semibold text-foreground mb-4">Choose Timeline</h2>
        <div className="flex items-center gap-3 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-44 justify-start text-left font-normal gap-2">
                <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                {fromDate ? format(fromDate, "MMM d, yyyy") : "From"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={fromDate} onSelect={setFromDate} />
            </PopoverContent>
          </Popover>

          <span className="text-muted-foreground text-sm">to</span>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-44 justify-start text-left font-normal gap-2">
                <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                {toDate ? format(toDate, "MMM d, yyyy") : "To"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={toDate} onSelect={setToDate} />
            </PopoverContent>
          </Popover>
        </div>
      </section>

      <section>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Place</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.length > 0 ? (
                filteredEvents.map((event, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{event.name}</TableCell>
                    <TableCell className="text-muted-foreground">{event.place}</TableCell>
                    <TableCell className="text-muted-foreground">{event.time}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                    No events found for this timeline.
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
