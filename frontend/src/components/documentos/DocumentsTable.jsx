import React from 'react';
import { Edit, Eye, Trash2, Upload } from 'lucide-react';

const ESTADO_CONFIG = {
  publicado:    { label: 'Publicado',    className: 'verificado' },
  borrador:     { label: 'Borrador',     className: 'borrador' },
  por_corregir: { label: 'Por corregir', className: 'por-corregir' },
};

const DocumentsTable = ({ documents, activeCategory, onTogglePublish, onPreview, onDelete, onEdit, onAddServicio }) => {
  return (
    <div className="docs-table-container fade-in">
      <table className="docs-table-new">
        <thead>
          <tr>
            <th>Nombre del documento</th>
            <th>Categoría</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc, idx) => {
            const id = doc.documento_id || doc.id;
            // Generar una clave única combinando tipo de documento + ID + índice como fallback
            const uniqueKey = `${activeCategory}_${doc.tipo_bien || doc.tipo_inmueble || doc.tipo_bienes_muebles || doc.aseguradora || doc.nombre_administradora || 'doc'}_${id}_${idx}`;
            const title = doc.titulo || doc.titulo_propiedad || `${doc.marca || ''} ${doc.modelo_anio || ''}`;
            const categoryLabel = doc.subTipo || activeCategory;
            const estadoKey = doc.estado_documento || (doc.publicado ? 'publicado' : 'borrador');
            const estadoConf = ESTADO_CONFIG[estadoKey] || ESTADO_CONFIG.borrador;

            return (
              <tr key={uniqueKey}>
                <td className="doc-name-cell-new">{title}</td>
                <td>{categoryLabel}</td>
                <td>
                  <span className={`doc-badge-status ${estadoConf.className}`}>
                    {estadoConf.label}
                  </span>
                </td>
                <td>
                  <div className="doc-actions-cell-new">
                    <button className="btn-action-icon-new" title="Editar" onClick={() => onEdit(doc)}>
                      <Edit size={16} />
                    </button>
                    <button className="btn-action-icon-new" title="Ver detalle" onClick={() => onPreview(doc)}>
                      <Eye size={16} />
                    </button>
                    {activeCategory === 'Bienes' && doc.tipo_bien === 'INMUEBLE' && (
                      <button className="btn-action-icon-new servicios" title="Subir Servicios" onClick={() => onAddServicio(doc)}>
                        <Upload size={16} />
                      </button>
                    )}
                    <button className="btn-action-icon-new delete" title="Eliminar" onClick={() => onDelete(doc)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default DocumentsTable;
