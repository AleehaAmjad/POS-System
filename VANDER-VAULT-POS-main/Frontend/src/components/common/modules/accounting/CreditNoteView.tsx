import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search } from 'lucide-react';

export const CreditNoteView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Credit Notes</h3>
            <p className="text-sm text-slate-600">Manage customer credit notes</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Create Credit Note</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Credit Note</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Credit Note No.</Label><Input placeholder="Auto-generated" disabled className="mt-1" /></div>
                </div>
                <div><Label>Customer</Label><Input placeholder="Customer name" className="mt-1" /></div>
                <div><Label>Reference Invoice</Label><Input placeholder="Original invoice number" className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Reason</Label><Input placeholder="Reason for credit note" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Create Credit Note</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search credit notes..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Credit Note No.</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Reference Invoice</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-04</TableCell>
              <TableCell className="font-medium">CN-001</TableCell>
              <TableCell>ABC Corp</TableCell>
              <TableCell>INV-2026-145</TableCell>
              <TableCell className="font-semibold">$850</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Applied</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-01</TableCell>
              <TableCell className="font-medium">CN-002</TableCell>
              <TableCell>XYZ Ltd</TableCell>
              <TableCell>INV-2026-132</TableCell>
              <TableCell className="font-semibold">$450</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
