import React from 'react';
import { DocumentView } from './DocumentView';

export const ExpenseView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'expense',
      title: 'Expense Management',
      description: 'Record operating expenses with automatic GL posting',
      referencePrefix: 'EXP',
      showExpenseCategory: true,
    }}
  />
);
