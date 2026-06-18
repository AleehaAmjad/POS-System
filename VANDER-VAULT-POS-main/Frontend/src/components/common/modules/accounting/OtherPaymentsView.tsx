import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search } from 'lucide-react';

export const OtherPaymentsView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Other Payments</h3>
            <p className="text-sm text-slate-600">Record miscellaneous payments</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Record Payment</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Payment No.</Label><Input placeholder="Auto-generated" disabled className="mt-1" /></div>
                </div>
                <div><Label>Description</Label><Input placeholder="Payment description" className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Payment Method</Label><Input placeholder="Cash/Check/Transfer" className="mt-1" /></div>
                <div><Label>Reference</Label><Input placeholder="Reference number" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Record Payment</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search payments..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Payment No.</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Payment Method</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-04</TableCell>
              <TableCell className="font-medium">PAY-001</TableCell>
              <TableCell>Miscellaneous office expense</TableCell>
              <TableCell className="font-semibold text-red-600">$320</TableCell>
              <TableCell>Cash</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-01</TableCell>
              <TableCell className="font-medium">PAY-002</TableCell>
              <TableCell>License renewal fee</TableCell>
              <TableCell className="font-semibold text-red-600">$500</TableCell>
              <TableCell>Credit Card</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Paid</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
