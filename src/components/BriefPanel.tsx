import { ClubData } from "@/types/club";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Users } from "lucide-react";

interface BriefPanelProps {
  data: ClubData;
}

export default function BriefPanel({ data }: BriefPanelProps) {
  return (
    <div className="space-y-8">
      {/* Heading 1: About */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <FileText className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">About</h2>
        </div>
        <div className="border border-border rounded bg-card p-4 text-xs text-muted-foreground leading-relaxed min-h-[80px] glow-border">
          {data.about || "No data available"}
        </div>
      </section>

      {/* Heading 2: People */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">People</h2>
        </div>

        {/* Subheading: Role / Email table */}
        <div className="border border-border rounded overflow-hidden glow-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 border-b border-border">
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold w-[40%]">Role</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold">Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.people.length > 0 ? (
                data.people.map((person, i) => (
                  <TableRow key={i} className="border-b border-border/50 hover:bg-primary/5 transition-colors">
                    <TableCell className="text-xs font-medium text-foreground">{person.role}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{person.email}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={2} className="text-xs text-muted-foreground text-center py-6">No data available</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* PO Email textbox */}
        <div className="mt-4">
          <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">PO Email</label>
          <div className="border border-border rounded bg-card p-3 mt-1.5 text-xs text-primary glow-border">
            {data.poEmail || "No data available"}
          </div>
        </div>
      </section>
    </div>
  );
}
