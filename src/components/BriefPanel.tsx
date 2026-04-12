import { ClubData } from "@/types/club";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface BriefPanelProps {
  data: ClubData;
}

export default function BriefPanel({ data }: BriefPanelProps) {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-semibold text-foreground mb-3">About</h2>
        <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground leading-relaxed min-h-[80px]">
          {data.about}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-foreground mb-3">People</h2>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40%]">Role</TableHead>
                <TableHead>Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.people.map((person, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{person.role}</TableCell>
                  <TableCell className="text-muted-foreground">{person.email}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="mt-4">
          <label className="text-sm font-medium text-foreground">PO Email</label>
          <div className="bg-muted rounded-lg p-3 mt-1 text-sm text-muted-foreground">
            {data.poEmail}
          </div>
        </div>
      </section>
    </div>
  );
}
