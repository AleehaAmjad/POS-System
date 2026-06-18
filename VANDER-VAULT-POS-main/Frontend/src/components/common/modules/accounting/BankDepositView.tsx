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

export const BankDepositView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Bank Deposits</h3>
            <p className="text-sm text-slate-600">Record and track bank deposits</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Record Deposit</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Record Bank Deposit</DialogTitle></DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Date</Label><Input type="date" className="mt-1" /></div>
                  <div><Label>Deposit No.</Label><Input placeholder="Auto-generated" disabled className="mt-1" /></div>
                </div>
                <div><Label>Bank Account</Label>
                  <Select><SelectTrigger className="mt-1"><SelectValue placeholder="Select account" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">Primary Business Account</SelectItem>
                      <SelectItem value="savings">Savings Account</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Amount</Label><Input type="number" placeholder="0.00" className="mt-1" /></div>
                <div><Label>Description</Label><Input placeholder="Enter description" className="mt-1" /></div>
                <div><Label>Reference</Label><Input placeholder="Reference number" className="mt-1" /></div>
              </div>
              <DialogFooter><Button variant="outline">Cancel</Button><Button>Record Deposit</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search deposits..." className="pl-10" />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Deposit No.</TableHead>
              <TableHead>Bank Account</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-05</TableCell>
              <TableCell className="font-medium">DEP-001</TableCell>
              <TableCell>Primary Business Account</TableCell>
              <TableCell className="font-semibold text-green-600">$12,450</TableCell>
              <TableCell>Customer payments batch</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Cleared</Badge></TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-03</TableCell>
              <TableCell className="font-medium">DEP-002</TableCell>
              <TableCell>Primary Business Account</TableCell>
              <TableCell className="font-semibold text-green-600">$8,200</TableCell>
              <TableCell>Cash sales deposit</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Pending</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
