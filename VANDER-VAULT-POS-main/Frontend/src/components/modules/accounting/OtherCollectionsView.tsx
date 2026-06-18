import { DocumentView } from './DocumentView';

export const OtherCollectionsView: React.FC = () => (
  <DocumentView
    config={{
      docType: 'other_collection',
      title: 'Other Collections',
      description: 'Miscellaneous cash or bank collections',
      referencePrefix: 'OC',
    }}
  />
);
