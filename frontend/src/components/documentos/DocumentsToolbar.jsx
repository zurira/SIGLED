import React from 'react';
import { Search, Plus } from 'lucide-react';

const DocumentsToolbar = ({ searchQuery, onSearchChange, onOpenAddModal }) => {
  return (
    <div className="docs-toolbar">
      <div className="search-wrapper">
        <Search className="search-icon" size={18} />
        <input
          type="text"
          className="search-input"
          placeholder="Buscar documento..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <button className="btn-upload-doc" onClick={onOpenAddModal}>
        <Plus size={16} />
        <span>Subir documento</span>
      </button>
    </div>
  );
};

export default DocumentsToolbar;
