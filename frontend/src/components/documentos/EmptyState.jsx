import React from 'react';
import { File } from 'lucide-react';

const EmptyState = () => {
  return (
    <div className="docs-empty-state">
      <File size={40} />
      <p>No se encontraron documentos.</p>
      <span>Sube tus documentos para asegurar tu legado.</span>
    </div>
  );
};

export default EmptyState;
