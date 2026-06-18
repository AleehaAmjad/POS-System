import { DocumentView } from './DocumentView';

export const DebitNoteView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'debit_note',
      title: 'Debit Notes',
      description: 'Supplier debit notes and purchase adjustments',
      referencePrefix: 'DN',
    }}
  />
);
