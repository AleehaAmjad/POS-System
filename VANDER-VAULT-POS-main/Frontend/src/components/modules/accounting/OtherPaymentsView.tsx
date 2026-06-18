import { DocumentView } from './DocumentView';

export const OtherPaymentsView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'other_payment',
      title: 'Other Payments',
      description: 'Miscellaneous payments',
      referencePrefix: 'OP',
    }}
  />
);
