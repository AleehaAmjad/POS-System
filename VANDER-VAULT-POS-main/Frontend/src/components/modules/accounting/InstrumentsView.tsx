import { DocumentView } from './DocumentView';

export const InstrumentsView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'instrument',
      title: 'Instruments',
      description: 'Cheques, demand drafts, and promissory notes',
      referencePrefix: 'INS',
      showInstrumentFields: true,
    }}
  />
);
