import { DocumentView } from './DocumentView';

export const CreditNoteView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'credit_note',
      title: 'Credit Notes',
      description: 'Customer credit notes and return adjustments',
      referencePrefix: 'CN',
    }}
  />
);
