import { DocumentView } from './DocumentView';

export const FundsTransferView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'fund_transfer',
      title: 'Funds Transfer',
      description: 'Transfer funds between bank accounts',
      referencePrefix: 'FT',
      showTransferBanks: true,
    }}
  />
);
