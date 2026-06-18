import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search } from 'lucide-react';

export const DebitNoteView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Debit Notes</h3>
            <p className="text-sm text-slate-600">Manage vendor debit notes</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Create Debit Note</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Debit Note</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Debit Note No.</Label><Input placeholder="Auto-generated" disabled className="mt-1" /></div>
                </div>
                <div><Label>Vendor</Label><Input placeholder="Vendor name" className="mt-1" /></div>
                <div><Label>Reference Bill</Label><Input placeholder="Original bill number" className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Reason</Label><Input placeholder="Reason for debit note" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Create Debit Note</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search debit notes..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Debit Note No.</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Reference Bill</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-03</TableCell>
              <TableCell className="font-medium">DN-001</TableCell>
              <TableCell>XYZ Suppliers</TableCell>
              <TableCell>BILL-2026-089</TableCell>
              <TableCell className="font-semibold">$450</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-01-28</TableCell>
              <TableCell className="font-medium">DN-002</TableCell>
              <TableCell>ABC Vendors Ltd</TableCell>
              <TableCell>BILL-2026-076</TableCell>
              <TableCell className="font-semibold">$720</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Applied</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
