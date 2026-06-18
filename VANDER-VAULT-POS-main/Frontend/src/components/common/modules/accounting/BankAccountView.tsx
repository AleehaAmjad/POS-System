import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search, Edit, Eye } from 'lucide-react';

export const BankAccountView: React.FC = () => {
  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Bank Accounts</h3>
            <p className="text-sm text-slate-600">Manage bank accounts and balances</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Bank Account
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Bank Account</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label>Account Name</Label>
                  <Input placeholder="e.g., Primary Business Account" className="mt-1" />
                </div>
                <div>
                  <Label>Bank Name</Label>
                  <Input placeholder="e.g., First National Bank" className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Account Number</Label>
                    <Input placeholder="Account number" className="mt-1" />
                  </div>
                  <div>
                    <Label>Routing Number</Label>
                    <Input placeholder="Routing number" className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Account Type</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="checking">Checking</SelectItem>
                        <SelectItem value="savings">Savings</SelectItem>
                        <SelectItem value="credit">Credit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Opening Balance</Label>
                    <Input type="number" placeholder="0.00" className="mt-1" />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline">Cancel</Button>
                <Button>Add Account</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <Input placeholder="Search bank accounts..." className="pl-10" />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Account Name</TableHead>
              <TableHead>Bank Name</TableHead>
              <TableHead>Account Number</TableHead>
              <TableHead>Account Type</TableHead>
              <TableHead>Current Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">Primary Business Account</TableCell>
              <TableCell>First National Bank</TableCell>
              <TableCell>****5678</TableCell>
              <TableCell>Checking</TableCell>
              <TableCell className="font-semibold text-green-600">$125,450</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Savings Account</TableCell>
              <TableCell>First National Bank</TableCell>
              <TableCell>****2341</TableCell>
              <TableCell>Savings</TableCell>
              <TableCell className="font-semibold text-green-600">$50,000</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">Business Credit Card</TableCell>
              <TableCell>Chase Bank</TableCell>
              <TableCell>****8912</TableCell>
              <TableCell>Credit</TableCell>
              <TableCell className="font-semibold text-red-600">-$12,340</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Active</Badge></TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm"><Eye className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm"><Edit className="w-4 h-4" /></Button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
