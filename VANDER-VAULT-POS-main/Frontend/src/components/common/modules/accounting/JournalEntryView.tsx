import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Plus, Search, Eye } from 'lucide-react';

export const JournalEntryView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <Card className="p-6 border-slate-200">
      <div className="space-y-4">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Journal Entries</h3>
            <p className="text-sm text-slate-600">Record and manage journal entries</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Journal Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Create Journal Entry</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Date</Label>
                    <Input type="date" className="mt-1" />
                  </div>
                  <div>
                    <Label>Reference No.</Label>
                    <Input placeholder="JE-2026-XXX" className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Input placeholder="Enter description" className="mt-1" />
                </div>
                <div>
                  <Label>Entry Lines</Label>
                  <div className="mt-2 border border-slate-200 rounded-lg p-4">
                    <div className="grid grid-cols-5 gap-2 mb-2 text-sm font-medium text-slate-700">
                      <div>Account</div>
                      <div className="col-span-2">Description</div>
                      <div>Debit</div>
                      <div>Credit</div>
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-2">
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1000">1000 - Cash</SelectItem>
                            <SelectItem value="1100">1100 - Accounts Receivable</SelectItem>
                            <SelectItem value="4000">4000 - Sales Revenue</SelectItem>
                            <SelectItem value="5000">5000 - COGS</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input placeholder="Line description" className="col-span-2" />
                        <Input type="number" placeholder="0.00" />
                        <Input type="number" placeholder="0.00" />
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1000">1000 - Cash</SelectItem>
                            <SelectItem value="1100">1100 - Accounts Receivable</SelectItem>
                            <SelectItem value="4000">4000 - Sales Revenue</SelectItem>
                            <SelectItem value="5000">5000 - COGS</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input placeholder="Line description" className="col-span-2" />
                        <Input type="number" placeholder="0.00" />
                        <Input type="number" placeholder="0.00" />
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="mt-3">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Line
                    </Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline">Save as Draft</Button>
                <Button>Post Entry</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input 
              placeholder="Search journal entries..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className="pl-10" 
            />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="posted">Posted</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Entry No.</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Total Debit</TableHead>
              <TableHead>Total Credit</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>2026-02-05</TableCell>
              <TableCell className="font-medium">JE-2026-048</TableCell>
              <TableCell>Sales revenue - February Week 1</TableCell>
              <TableCell className="font-semibold">$15,250</TableCell>
              <TableCell className="font-semibold">$15,250</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
              <TableCell>
                <Button variant="ghost" size="sm">
                  <Eye className="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-04</TableCell>
              <TableCell className="font-medium">JE-2026-047</TableCell>
              <TableCell>Inventory purchase from vendor</TableCell>
              <TableCell className="font-semibold">$8,900</TableCell>
              <TableCell className="font-semibold">$8,900</TableCell>
              <TableCell><Badge className="bg-green-100 text-green-700">Posted</Badge></TableCell>
              <TableCell>
                <Button variant="ghost" size="sm">
                  <Eye className="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell>2026-02-03</TableCell>
              <TableCell className="font-medium">JE-2026-046</TableCell>
              <TableCell>Monthly payroll accrual</TableCell>
              <TableCell className="font-semibold">$125,450</TableCell>
              <TableCell className="font-semibold">$125,450</TableCell>
              <TableCell><Badge className="bg-yellow-100 text-yellow-700">Draft</Badge></TableCell>
              <TableCell>
                <Button variant="ghost" size="sm">
                  <Eye className="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
