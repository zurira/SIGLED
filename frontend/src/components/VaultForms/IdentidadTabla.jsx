import React, { useState } from 'react';
import { Eye, Upload, File as FileIcon, CheckCircle, Trash2, Edit2 } from 'lucide-react';
import './IdentidadTabla.css';

const TIPOS_DOCUMENTO = [
  { id: '1', label: 'Acta de Nacimiento', key: 'ACTA_NACIMIENTO', obligatorio: true },
  { id: '2', label: 'CURP', key: 'CURP', obligatorio: true },
  { id: '3', label: 'Identificación Oficial (INE)', key: 'INE', obligatorio: true },
  { id: '4', label: 'Pasaporte', key: 'PASAPORTE', obligatorio: false },
  { id: '5', label: 'Cédula Profesional', key: 'CEDULA', obligatorio: false },
  { id: '6', label: 'Visa', key: 'VISA', obligatorio: false },
  { id: '7', label: 'Cartilla Militar', key: 'CARTILLA', obligatorio: false },
  { id: '8', label: 'Otro', key: 'OTRO', obligatorio: false }
];

const IdentidadTabla = ({ documentos = [], onUpload, onPreview, onDelete, onEdit }) => {
  const getDocPorTipo = (tipoId) => documentos.find(d => String(d.tipo_documento_id) === String(tipoId));

  return (
    <div className="identidad-tabla-container">
      <table className="identidad-tabla">
        <thead>
          <tr>
            <th>Documento</th>
            <th>Estado</th>
            <th>Archivo</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {TIPOS_DOCUMENTO.map((tipo) => {
            const doc = getDocPorTipo(tipo.id);
            const hasFile = doc && doc.ruta_almacenamiento;

            return (
              <tr key={tipo.id} className={doc ? 'row-filled' : 'row-empty'}>
                <td>
                  <div className="doc-label-container">
                    <span className="doc-label">{tipo.label}</span>
                    {tipo.obligatorio && <span className="badge-obligatorio">Obligatorio</span>}
                  </div>
                </td>
                <td>
                  {doc ? (
                    <span className="status-cargado"><CheckCircle size={14} className="icon-mr"/> Cargado</span>
                  ) : (
                    <span className="status-pendiente">Pendiente</span>
                  )}
                </td>
                <td>
                  {doc ? (
                    <div className="file-info">
                      <FileIcon size={14} className="icon-mr text-gray-500" />
                      <span className="file-name" title={doc.nombre_archivo || doc.titulo}>
                        {doc.nombre_archivo || doc.titulo || 'Archivo adjunto'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">Sin archivo</span>
                  )}
                </td>
                <td>
                  <div className="acciones-container">
                    {doc ? (
                      <>
                        {hasFile && (
                          <button
                            type="button"
                            className="btn-accion btn-preview"
                            onClick={() => onPreview({
                              nombre_archivo: doc.nombre_archivo || doc.titulo,
                              url: `http://localhost:4000${doc.ruta_almacenamiento}`,
                              tipo_mime: doc.tipo_mime || 'application/pdf',
                            })}
                            title="Ver documento"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-accion btn-edit"
                          onClick={() => onEdit(doc)}
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-accion btn-delete"
                          onClick={() => onDelete(doc.id || doc.documento_id)}
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-upload"
                        onClick={() => onUpload(tipo)}
                      >
                        <Upload size={14} className="icon-mr" /> Subir
                      </button>
                    )}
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

export default IdentidadTabla;
