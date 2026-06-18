import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search } from 'lucide-react';

export const OtherContactSettlementView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Other Contact Settlement</h3>
            <p className="text-sm text-slate-600">Manage settlements with contacts</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />New Settlement</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Settlement</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Settlement No.</Label><Input placeholder="Auto-generated" disabled className="mt-1" /></div>
                </div>
                <div><Label>Contact Name</Label><Input placeholder="Contact/Partner name" className="mt-1" /></div>
                <div><Label>Settlement Type</Label><Input placeholder="e.g., Partner settlement, Loan settlement" className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Description</Label><Input placeholder="Settlement description" className="mt-1" /></div>
                <div><Label>Payment Method</Label><Input placeholder="Cash/Check/Transfer" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Record Settlement</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search settlements..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Settlement No.</TableHead>
              <TableHead>Contact Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Payment Method</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-05</TableCell>
              <TableCell className="font-medium">SET-001</TableCell>
              <TableCell>John Smith (Partner)</TableCell>
              <TableCell>Partner Settlement</TableCell>
              <TableCell className="font-semibold">$3,200</TableCell>
              <TableCell>Bank Transfer</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Settled</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-01</TableCell>
              <TableCell className="font-medium">SET-002</TableCell>
              <TableCell>Mary Johnson (Investor)</TableCell>
              <TableCell>Loan Repayment</TableCell>
              <TableCell className="font-semibold">$10,000</TableCell>
              <TableCell>Cheque</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
