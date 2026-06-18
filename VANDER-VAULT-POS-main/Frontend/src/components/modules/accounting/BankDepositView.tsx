import { DocumentView } from './DocumentView';

export const BankDepositView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'bank_deposit',
      title: 'Bank Deposits',
      description: 'Record cash deposits to bank accounts',
      referencePrefix: 'DEP',
      showDepositBank: true,
    }}
  />
);
