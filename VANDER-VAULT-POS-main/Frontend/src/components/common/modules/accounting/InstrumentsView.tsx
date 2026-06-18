import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search } from 'lucide-react';

export const InstrumentsView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Payment Instruments</h3>
            <p className="text-sm text-slate-600">Manage cheques, drafts, and other instruments</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Add Instrument</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Payment Instrument</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Instrument No.</Label><Input placeholder="e.g., CHQ-001" className="mt-1" /></div>
                </div>
                <div><Label>Instrument Type</Label>
                  <Select><SelectTrigger className="mt-1"><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="draft">Bank Draft</SelectItem>
                      <SelectItem value="po">Payment Order</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Bank</Label><Input placeholder="Bank name" className="mt-1" /></div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Payee</Label><Input placeholder="Payee name" className="mt-1" /></div>
                <div><Label>Due Date</Label><Input type="date" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Add Instrument</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input placeholder="Search instruments..." className="pl-10" />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cleared">Cleared</SelectItem>
              <SelectItem value="bounced">Bounced</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Instrument No.</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Bank</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Due Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-05</TableCell>
              <TableCell className="font-medium">CHQ-001</TableCell>
              <TableCell>Cheque</TableCell>
              <TableCell>First National Bank</TableCell>
              <TableCell>XYZ Suppliers</TableCell>
              <TableCell className="font-semibold">$2,500</TableCell>
              <TableCell>2026-02-15</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-01</TableCell>
              <TableCell className="font-medium">DD-001</TableCell>
              <TableCell>Bank Draft</TableCell>
              <TableCell>Chase Bank</TableCell>
              <TableCell>ABC Corp</TableCell>
              <TableCell className="font-semibold">$5,000</TableCell>
              <TableCell>2026-02-10</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Cleared</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
