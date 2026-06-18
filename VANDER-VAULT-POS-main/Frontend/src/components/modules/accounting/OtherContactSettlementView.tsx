import { DocumentView } from './DocumentView';

export const OtherContactSettlementView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'other_contact_settlement',
      title: 'Other Contact Settlement',
      description: 'Settle payables and contact balances',
      referencePrefix: 'OCS',
    }}
  />
);
