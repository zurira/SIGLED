import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchFileBlob } from '../utils/fileUtils';
import Sidebar from '../components/navigation/Sidebar';
import IdentidadFormModal from '../components/documentos/IdentidadFormModal';
import IdentidadConsultaModal from '../components/documentos/IdentidadConsultaModal';
import FinanzasFormModal from '../components/documentos/FinanzasFormModal';
import FinanzasConsultaModal from '../components/documentos/FinanzasConsultaModal';
import PatrimonioFormModal from '../components/documentos/BienesFormModal';
import PatrimonioConsultaModal from '../components/documentos/BienesConsultaModal';
import FiscalFormModal from '../components/documentos/FiscalFormModal';
import FiscalConsultaModal from '../components/documentos/FiscalConsultaModal';
import InformativosFormModal from '../components/documentos/InformativosFormModal';
import InformativosConsultaModal from '../components/documentos/InformativosConsultaModal';
import PrevisionFormModal from '../components/documentos/PrevisionFormModal';
import PrevisionConsultaModal from '../components/documentos/PrevisionConsultaModal';
import TestamentoFormModal from '../components/documentos/TestamentoFormModal';
import TestamentoConsultaModal from '../components/documentos/TestamentoConsultaModal';
import ServiciosModal from '../components/documentos/ServiciosModal';
import VaultFormModal from '../components/documentos/VaultFormModal';
import FilePreviewModal from '../components/documentos/FilePreviewModal';
import { Search, Upload, Edit3, Eye, Trash2, ChevronLeft, ChevronRight, User, Plus, X, Receipt, Menu } from 'lucide-react';
import NotificacionesBell from '../components/common/NotificacionesBell';
import {
  getIdentidad, addIdentidad, updateIdentidad, deleteIdentidad,
  getFinanzas, addFinanza, updateFinanza, getFinanzaDetail, deleteFinanza,
  addFinanzaArchivo, deleteFinanzaArchivo,
  getBienes, getBienDetail, addInmueble, addMueble, updateInmueble, updateMueble, deleteBien,
  getFiscales, addFiscal, getFiscalDetail, updateFiscal, deleteFiscal,
  getInformativos, addInformativo, getInformativoDetail, updateInformativo, deleteInformativo,
  getPrevision, addSeguro, addAfore, getPrevisionDetail, updateSeguro, updateAfore, deletePrevision,
  getTestamentos, getTestamentoDetail, addTestamento, updateTestamento, deleteTestamento,
  getServicios, addServicio, updateServicio, deleteServicio,
} from '../services/documentos.service';

import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import '../css/DocumentosPage.css';

/* ── Config de categorías ── */
const categorias = [
  { id: 'Identidad', label: 'Identidad' },
  { id: 'Finanzas', label: 'Finanzas' },
  { id: 'Bienes', label: 'Bienes' },
  { id: 'Fiscal', label: 'Fiscal' },
  { id: 'Informativos', label: 'Informativos' },
  { id: 'Proteccion', label: 'Protección y previsión' },
  { id: 'Testamento', label: 'Testamento' },
];

/* ── Helpers para etiquetas de tabla por categoría ── */
const getNombreRegistro = (doc, tab) => {
  switch (tab) {
    case 'Identidad':
      return doc.titulo || 'Expediente de Identidad';
    case 'Finanzas':
      return doc.banco ? `${doc.banco} — ${doc.numero_cuenta || ''}` : doc.titulo || 'Cuenta financiera';
    case 'Bienes':
      if (doc.tipo_bien === 'INMUEBLE') {
        return doc.titulo_propiedad.trim() || 'Bien Inmueble';
      } else {
        return `${doc.marca || ''} ${doc.modelo_anio || ''}`.trim() || 'Bien Mueble';
      }
    case 'Fiscal':
      return doc.rfc ? `RFC: ${doc.rfc}` : 'Registro fiscal';
    case 'Informativos':
      return doc.titulo || doc.url_acceso || 'Acceso digital';
    case 'Proteccion':
      return doc.aseguradora
        ? `Seguro — ${doc.aseguradora}`
        : doc.afore_nombre
          ? `AFORE — ${doc.afore_nombre}`
          : 'Previsión';
    case 'Testamento':
      return `Testamento ${doc.tipo_testamento || ''} — ${doc.lugar_firma || ''}`;
    default:
      return doc.titulo || doc.nombre || 'Registro';
  }
};

const getEstadoBadge = (doc) => {
  const est = doc.estado_documento || doc.estado || 'borrador';
  return est === 'publicado' ? 'published' : 'draft';
};

const getEstadoLabel = (doc) => {
  const est = doc.estado_documento || doc.estado || 'borrador';
  return est === 'publicado' ? 'Publicado' : 'Borrador';
};

const getCategoryLabel = (tab, doc) => {
  if (tab === 'Bienes') {
    return doc.tipo_bien === 'INMUEBLE' ? 'Bien Inmueble' : 'Bien Mueble';
  }
  return '';
};

const DocumentosPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logoutUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('Identidad');
  const [documentos, setDocumentos] = useState([]);

  // Identidad modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isConsultaOpen, setIsConsultaOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [identidadTarget, setIdentidadTarget] = useState(null);

  // Finanzas modals
  const [isFinFormOpen, setIsFinFormOpen] = useState(false);
  const [isFinConsultaOpen, setIsFinConsultaOpen] = useState(false);
  const [finFormMode, setFinFormMode] = useState('add');
  const [finTargetCuenta, setFinTargetCuenta] = useState(null);
  const [finDetalleCuenta, setFinDetalleCuenta] = useState(null);

  // Bienes ConsultaModal + FormModal
  const [isPatConsultaOpen, setIsPatConsultaOpen] = useState(false);
  const [patDetalleBien, setPatDetalleBien] = useState(null);
  const [isBienesConsultaOpen, setIsBienesConsultaOpen] = useState(false);
  const [bienDetalle, setBienDetalle] = useState(null);
  const [isBienesFormOpen, setIsBienesFormOpen] = useState(false);
  const [bienesFormMode, setBienesFormMode] = useState('add');
  const [bienTargetRegistro, setBienTargetRegistro] = useState(null);

  // Fiscal ConsultaModal
  const [isFisConsultaOpen, setIsFisConsultaOpen] = useState(false);
  const [fisDetalleFiscal, setFisDetalleFiscal] = useState(null);

  // Informativos ConsultaModal
  const [isInfConsultaOpen, setIsInfConsultaOpen] = useState(false);
  const [infDetalleInformativo, setInfDetalleInformativo] = useState(null);

  // Previsión ConsultaModal
  const [isPreConsultaOpen, setIsPreConsultaOpen] = useState(false);
  const [preDetallePrevision, setPreDetallePrevision] = useState(null);

  // Servicios Modal
  const [isServiciosOpen, setIsServiciosOpen] = useState(false);
  const [serviciosTargetBien, setServiciosTargetBien] = useState(null);
  const [serviciosMode, setServiciosMode] = useState('add');
  const [serviciosTargetServicio, setServiciosTargetServicio] = useState(null);


  // Custom Confirmation Modal
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  });

  // Generic vault modal (Testamento)
  const [isVaultOpen, setIsVaultOpen] = useState(false);

  // ── Patrimonio ────────────────────────────────────────────────────────────
  const [isPatFormOpen, setIsPatFormOpen] = useState(false);
  const [patFormMode, setPatFormMode] = useState('add');
  const [patTargetBien, setPatTargetBien] = useState(null);

  // ── Fiscal ────────────────────────────────────────────────────────────────
  const [isFisFormOpen, setIsFisFormOpen] = useState(false);
  const [fisFormMode, setFisFormMode] = useState('add');
  const [fisTargetRegistro, setFisTargetRegistro] = useState(null);

  // ── Informativos ──────────────────────────────────────────────────────────
  const [isInfFormOpen, setIsInfFormOpen] = useState(false);
  const [infFormMode, setInfFormMode] = useState('add');
  const [infTargetRegistro, setInfTargetRegistro] = useState(null);

  // ── Previsión ─────────────────────────────────────────────────────────────
  const [isPreFormOpen, setIsPreFormOpen] = useState(false);
  const [preFormMode, setPreFormMode] = useState('add');
  const [preTargetRegistro, setPreTargetRegistro] = useState(null);

  // ── Testamento ─────────────────────────────────────────────────────────────
  const [isTestConsultaOpen, setIsTestConsultaOpen] = useState(false);
  const [testDetalleTestamento, setTestDetalleTestamento] = useState(null);
  const [isTestFormOpen, setIsTestFormOpen] = useState(false);
  const [testFormMode, setTestFormMode] = useState('add');
  const [testTargetRegistro, setTestTargetRegistro] = useState(null);

  // ── NUEVOS ESTADOS: Control del Visor Interno Embebido ──
  const [previewData, setPreviewData] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const handleOpenInternalPreview = async (fileInfo) => {
    try {
      let url = fileInfo.url;
      if (!url) { setPreviewData(fileInfo); setIsPreviewOpen(true); return; }

      if (url.startsWith('blob:')) {
        // Ya es un blob local — usar directo
      } else if (url.startsWith('/uploads/') || url.startsWith('/api/uploads/') || (!url.startsWith('http') && !url.startsWith('blob:'))) {
        // Ruta cruda de BD — obtener blob con JWT
        url = await fetchFileBlob(url);
      } else if (url.startsWith('http')) {
        // URL absoluta del API (buildFileUrl) — necesita JWT para el static protegido
        url = await fetchFileBlob(url);
      }
      setPreviewData({ ...fileInfo, url });
      setIsPreviewOpen(true);
    } catch (err) {
      alert('No se pudo cargar la vista previa: ' + err.message);
    }
  };

  /* ── Fetch según pestaña ── */
  const fetchDocumentos = async () => {
    try {
      setLoading(true);
      let respuesta;
      let datos = [];

      switch (activeTab) {
        case 'Identidad':
          respuesta = await getIdentidad();
          datos = Array.isArray(respuesta)
            ? respuesta
            : respuesta.expedientes || respuesta.documentos || [];
          break;
        case 'Finanzas':
          respuesta = await getFinanzas();
          datos = Array.isArray(respuesta) ? respuesta : respuesta.documentos || [];
          break;
        case 'Bienes':
          respuesta = await getBienes();
          // Combinar inmuebles y muebles
          datos = [...(respuesta.inmuebles || []), ...(respuesta.muebles || [])];
          break;
        case 'Fiscal':
          respuesta = await getFiscales();
          datos = Array.isArray(respuesta) ? respuesta : respuesta.fiscales || [];
          break;
        case 'Informativos':
          respuesta = await getInformativos();
          datos = Array.isArray(respuesta) ? respuesta : respuesta.informativos || [];
          break;
        case 'Proteccion':
          respuesta = await getPrevision();
          // Combinar seguros y afores
          datos = [...(respuesta.seguros || []), ...(respuesta.afores || [])];
          break;
        case 'Testamento':
          respuesta = await getTestamentos();
          datos = Array.isArray(respuesta) ? respuesta : respuesta.testamentos || [];
          break;
        default:
          datos = [];
      }

      setDocumentos(datos);
    } catch (error) {
      console.error('Error al cargar documentos:', error);
      setDocumentos([]);
    } finally {
      setLoading(false);
    }
  };

  /* ── Toggle estado documento (Publicar/Borrador) ── */
  // La función handleToggleEstado ha sido eliminada para evitar que los usuarios salten la validación del formulario al cambiar a 'publicado'.

  /* ── Bienes: Ver detalle ── */
  const handleVerBien = async (bienId) => {
    try {
      setLoading(true);
      const detalle = await getBienDetail(bienId);
      setIsBienesConsultaOpen(true);
      setBienDetalle(detalle);
    } catch (err) {
      console.error(err);
      showToast('error', 'Error al cargar el detalle del bien.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Bienes: Editar ── */
  const handleEditarBien = async (bienId) => {
    try {
      setLoading(true);
      // Fetch full detail instead of relying on the summarized array
      const detalle = await getBienDetail(bienId);
      setBienTargetRegistro(detalle);
      setBienesFormMode('edit');
      setIsBienesFormOpen(true);
    } catch (err) {
      console.error(err);
      showToast('error', 'Error al cargar el detalle del bien para editar.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Servicios: Agregar / Editar ── */
  const handleAgregarServicio = (bien) => {
    setServiciosTargetBien(bien);
    setServiciosMode('add');
    setServiciosTargetServicio(null);
    setIsServiciosOpen(true);
  };

  const handleSaveServicio = async (servicioData) => {
    try {
      setLoading(true);
      const { addRecibo, updateServicio } = await import('../services/documentos.service');

      // If it has a file, it's a Recibo being added
      if (servicioData instanceof FormData) {
        await addRecibo(servicioData);
        showToast('success', 'Recibo / documento guardado correctamente.');
      } else {
        if (serviciosMode === 'edit' && serviciosTargetServicio) {
          await updateServicio(serviciosTargetBien.id, serviciosTargetServicio.id, servicioData);
          showToast('success', 'Servicio actualizado correctamente.');
        } else {
          // Fallback if needed, though ServiciosModal will now send FormData
          const { addServicio } = await import('../services/documentos.service');
          await addServicio(serviciosTargetBien.id, servicioData);
          showToast('success', 'Servicio registrado correctamente.');
        }
      }
      setIsServiciosOpen(false);
      fetchDocumentos();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al guardar.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Bienes: Eliminar ── */
  const handleDeleteBien = async (bienId) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este bien?')) {
      return;
    }
    try {
      setLoading(true);
      await deleteBien(bienId);
      showToast('success', 'Bien eliminado correctamente.');
      fetchDocumentos();
    } catch (err) {
      console.error(err);
      showToast('error', 'Error al eliminar el bien.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Bienes: Guardar (Agregar / Editar) ── */
  const handleSaveBienes = async ({ tipoBien, formInm, formMue, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      // Helper: build FormData serializing arrays as JSON strings
      const buildFd = (datos) => {
        const fd = new FormData();
        Object.keys(datos || {}).forEach(key => {
          const val = datos[key];
          if (Array.isArray(val)) {
            fd.append(key, JSON.stringify(val));
          } else {
            fd.append(key, val ?? '');
          }
        });
        fd.append('estado_documento', targetState);
        // Also pass publicado flag to handle state on create
        fd.append('publicado', estado === 'published' ? 'true' : 'false');
        return fd;
      };

      if (bienesFormMode === 'edit' && bienTargetRegistro) {
        const bienId = bienTargetRegistro.documento_id || bienTargetRegistro.id;

        const fd = buildFd(tipoBien === 'INMUEBLE' ? formInm : formMue);

        // Attach new files from queue to FormData (first file goes as 'archivo')
        const newFiles = filesState.filter(f => f.fileObj);
        if (newFiles.length > 0) {
          fd.append('archivo', newFiles[0].fileObj);
          fd.append('tipo_doc_archivo', newFiles[0].tipo_doc || 'Documento');
        }

        if (tipoBien === 'INMUEBLE') {
          await updateInmueble(bienId, fd);
        } else {
          await updateMueble(bienId, fd);
        }

        showToast('success', estado === 'published' ? 'Bien publicado correctamente.' : 'Borrador de bien actualizado.');
      } else {
        // Modo agregar
        const fd = buildFd(tipoBien === 'INMUEBLE' ? formInm : formMue);

        const newFiles = filesState.filter(f => f.fileObj);
        if (newFiles.length > 0) {
          fd.append('archivo', newFiles[0].fileObj);
          fd.append('tipo_doc_archivo', newFiles[0].tipo_doc || 'Documento');
        }

        let res;
        if (tipoBien === 'INMUEBLE') {
          res = await addInmueble(fd);
        } else {
          res = await addMueble(fd);
        }

        showToast('success', estado === 'published' ? 'Bien publicado correctamente.' : 'Borrador de bien guardado.');
      }

      setIsBienesFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.error || 'Ocurrió un error al guardar el bien.';
      showToast('error', errMsg);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    fetchDocumentos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  /* ── Identidad: guardar expediente ── */
  const handleSaveExpediente = async ({ form, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      const fd = new FormData();
      fd.append('titulo', form.titulo || 'Expediente de Identidad');
      fd.append('estado_documento', targetState);
      fd.append('nombre_padre', form.nombre_padre || '');
      fd.append('nombre_madre', form.nombre_madre || '');

      if (formMode === 'edit' && identidadTarget) {
        fd.append('archivos_eliminar', JSON.stringify(filesToDelete));
      }

      // Preparar nuevos archivos (los que tienen fileObj)
      const nuevosArchivos = filesState.filter(f => f.fileObj);
      const archivosData = nuevosArchivos.map((f, i) => ({
        index: i,
        tipo_documento_id: f.tipo_documento_id,
        curp_texto: f.tipo_documento_id === 2 ? form.curpTexto : null,
        fecha_vencimiento: f.fecha_vencimiento || null
      }));

      fd.append('archivos_data', JSON.stringify(archivosData));

      nuevosArchivos.forEach(f => {
        fd.append('archivos', f.fileObj);
      });

      if (formMode === 'edit' && identidadTarget) {
        await updateIdentidad(identidadTarget.documento_id, fd);
      } else {
        await addIdentidad(fd);
      }

      showToast('success', estado === 'published' ? '¡Expediente publicado!' : 'Borrador guardado exitosamente.');
      setIsFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      console.error('Error al guardar expediente:', err);
      showToast('error', err.response?.data?.error || 'Ocurrió un error al sincronizar con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Finanzas: guardar expediente (Agregar / Editar) ── */
  const handleSaveFinanzas = async ({ form, beneficiarios, inversiones, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      if (finFormMode === 'edit' && finTargetCuenta) {
        const docId = finTargetCuenta.finanza.documento_id;

        // 1. Eliminar archivos seleccionados
        for (const fileId of filesToDelete) {
          try { await deleteFinanzaArchivo(docId, fileId); } catch (e) { console.error(e); }
        }

        // 2. Construir FormData principal para actualizar cuenta
        const fd = new FormData();
        fd.append('tipo_cuenta_id', form.tipo_cuenta_id);
        fd.append('banco', form.banco);
        fd.append('numero_cuenta', form.numero_cuenta);
        fd.append('clabe', form.clabe);
        fd.append('correo_asociado', form.correo_asociado);
        fd.append('telefono_asociado', form.telefono_asociado);
        fd.append('usuario_movil', form.usuario_movil);
        fd.append('contrasena_movil', form.contrasena_movil);
        fd.append('usuario_pc', form.usuario_pc);
        fd.append('contrasena_pc', form.contrasena_pc);
        fd.append('tarjeta_debito_num', form.tarjeta_debito_num);
        fd.append('tarjeta_debito_vence', form.tarjeta_debito_vence);
        fd.append('tarjeta_credito_num', form.tarjeta_credito_num);
        fd.append('tarjeta_credito_vence', form.tarjeta_credito_vence);
        fd.append('beneficiarios', JSON.stringify(beneficiarios));
        fd.append('inversiones', JSON.stringify(inversiones));
        fd.append('estado_documento', targetState);

        const queued = filesState.filter(f => f.fileObj);
        if (queued.length > 0) {
          fd.append('archivo', queued[0].fileObj);
          fd.append('tipo_doc_archivo', queued[0].tipo_doc);
        }

        await updateFinanza(docId, fd);

        // 3. Subir el resto de archivos en cola
        for (let i = 1; i < queued.length; i++) {
          const fileFd = new FormData();
          fileFd.append('archivo', queued[i].fileObj);
          fileFd.append('tipo_doc', queued[i].tipo_doc);
          await addFinanzaArchivo(docId, fileFd);
        }

        showToast('success', estado === 'published' ? 'Cuenta bancaria publicada correctamente.' : 'Borrador de cuenta bancaria actualizado.');
      } else {
        // Modo agregar
        const fd = new FormData();
        fd.append('tipo_cuenta_id', form.tipo_cuenta_id);
        fd.append('banco', form.banco);
        fd.append('numero_cuenta', form.numero_cuenta);
        fd.append('clabe', form.clabe);
        fd.append('correo_asociado', form.correo_asociado);
        fd.append('telefono_asociado', form.telefono_asociado);
        fd.append('usuario_movil', form.usuario_movil);
        fd.append('contrasena_movil', form.contrasena_movil);
        fd.append('usuario_pc', form.usuario_pc);
        fd.append('contrasena_pc', form.contrasena_pc);
        fd.append('tarjeta_debito_num', form.tarjeta_debito_num);
        fd.append('tarjeta_debito_vence', form.tarjeta_debito_vence);
        fd.append('tarjeta_credito_num', form.tarjeta_credito_num);
        fd.append('tarjeta_credito_vence', form.tarjeta_credito_vence);
        fd.append('beneficiarios', JSON.stringify(beneficiarios));
        fd.append('inversiones', JSON.stringify(inversiones));
        fd.append('estado_documento', targetState);

        const queued = filesState.filter(f => f.fileObj);
        if (queued.length > 0) {
          fd.append('archivo', queued[0].fileObj);
          fd.append('tipo_doc_archivo', queued[0].tipo_doc);
        }

        const res = await addFinanza(fd);
        const newDocId = res.documento_id;

        // Subir los archivos restantes
        for (let i = 1; i < queued.length; i++) {
          const fileFd = new FormData();
          fileFd.append('archivo', queued[i].fileObj);
          fileFd.append('tipo_doc', queued[i].tipo_doc);
          await addFinanzaArchivo(newDocId, fileFd);
        }

        showToast('success', estado === 'published' ? 'Cuenta bancaria publicada correctamente.' : 'Borrador de cuenta bancaria guardado.');
      }

      setIsFinFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.error || 'Ocurrió un error al guardar la cuenta bancaria.';
      showToast('error', errMsg);
    } finally {
      setLoading(false);
    }
  };

  /* ── Identidad: eliminar expediente completo con confirmación visual ── */
  const handleDeleteExpediente = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Eliminar Expediente de Identidad',
      message: '¿Estás completamente seguro de que deseas eliminar tu expediente de identidad? Esta acción es irreversible.',
      onConfirm: async () => {
        try {
          setLoading(true);
          for (const doc of documentos) {
            await deleteIdentidad(doc.id);
          }
          showToast('success', 'Expediente de identidad eliminado por completo.');
          fetchDocumentos();
        } catch (err) {
          showToast('error', 'Ocurrió un error al eliminar el expediente.');
        } finally {
          setLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  /* ── Eliminar registro genérico con confirmación visual ── */
  const handleDeleteRegistro = (id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirmar Eliminación',
      message: '¿Estás seguro de que deseas eliminar este registro? Esta acción no se puede deshacer.',
      onConfirm: async () => {
        try {
          setLoading(true);
          switch (activeTab) {
            case 'Identidad': await deleteIdentidad(id); break;
            case 'Finanzas': await deleteFinanza(id); break;
            case 'Bienes': await deleteBien(id); break;
            case 'Fiscal': await deleteFiscal(id); break;
            case 'Informativos': await deleteInformativo(id); break;
            case 'Proteccion': await deletePrevision(id); break;
            case 'Testamento': await deleteTestamento(id); break;
            default: break;
          }
          showToast('success', 'Registro eliminado correctamente.');
          fetchDocumentos();
        } catch (err) {
          console.error('Error al eliminar registro:', err);
          showToast('error', 'Ocurrió un error al eliminar el registro.');
        } finally {
          setLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };


  /* ── Logout ── */
  const handleLogout = async () => {
    await logoutUser();
    showToast('success', 'Sesión cerrada de forma segura.');
    navigate('/login');
  };

  /* ── Filtrar documentos por búsqueda ── */
  const documentosFiltrados = documentos.filter(doc => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const nombre = getNombreRegistro(doc, activeTab).toLowerCase();
    return nombre.includes(term);
  });

  const isExpedientePublicado =
    documentos.length > 0 &&
    documentos.every(doc => doc.publicado === true || doc.publicado === 'true' || doc.estado_documento === 'publicado');

  const handleVerFinanza = async (id) => {
    try {
      setLoading(true);
      const detail = await getFinanzaDetail(id);
      setFinDetalleCuenta(detail);
      setIsFinConsultaOpen(true);
    } catch (err) {
      console.error(err);
      showToast('error', 'Ocurrió un error al obtener el detalle de la cuenta bancaria.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditarFinanza = async (id) => {
    try {
      setLoading(true);
      const detail = await getFinanzaDetail(id);
      setFinTargetCuenta(detail);
      setFinFormMode('edit');
      setIsFinFormOpen(true);
    } catch (err) {
      console.error(err);
      showToast('error', 'Ocurrió un error al obtener el detalle de la cuenta bancaria.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Fiscal: ver / editar ── */
  const handleVerFiscal = async (id) => {
    try {
      setLoading(true);
      const detail = await getFiscalDetail(id);
      setFisDetalleFiscal(detail);
      setIsFisConsultaOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle fiscal.'); }
    finally { setLoading(false); }
  };

  const handleEditarFiscal = async (id) => {
    try {
      setLoading(true);
      const detail = await getFiscalDetail(id);
      setFisTargetRegistro(detail);
      setFisFormMode('edit');
      setIsFisFormOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle fiscal.'); }
    finally { setLoading(false); }
  };

  const handleSaveFiscal = async ({ form, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));
      fd.append('estado_documento', targetState);

      // Archivos a eliminar
      if (fisFormMode === 'edit' && fisTargetRegistro) {
        fd.append('archivos_eliminar', JSON.stringify(filesToDelete || []));
      }

      // Nuevos archivos
      const nuevos = (filesState || []).filter(f => f.fileObj);
      const archivosData = nuevos.map((f, i) => ({ index: i, tipo_doc: f.tipo_doc }));
      if (archivosData.length > 0) fd.append('archivos_data', JSON.stringify(archivosData));
      nuevos.forEach(f => fd.append('archivos', f.fileObj));

      if (fisFormMode === 'edit' && fisTargetRegistro) {
        await updateFiscal(fisTargetRegistro.documento_id, fd);
        showToast('success', 'Perfil fiscal actualizado correctamente.');
      } else {
        await addFiscal(fd);
        showToast('success', estado === 'published' ? 'Perfil fiscal publicado.' : 'Borrador fiscal guardado.');
      }
      setIsFisFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al guardar el perfil fiscal.');
    } finally { setLoading(false); }
  };

  /* ── Informativos: ver / editar ── */
  const handleVerInformativo = async (id) => {
    try {
      setLoading(true);
      const detail = await getInformativoDetail(id);
      setInfDetalleInformativo(detail);
      setIsInfConsultaOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle del acceso.'); }
    finally { setLoading(false); }
  };

  const handleEditarInformativo = async (id) => {
    try {
      setLoading(true);
      const detail = await getInformativoDetail(id);
      setInfTargetRegistro(detail);
      setInfFormMode('edit');
      setIsInfFormOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle del acceso.'); }
    finally { setLoading(false); }
  };

  const handleSaveInformativo = async ({ form, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));
      fd.append('estado_documento', targetState);

      // Archivos a eliminar
      if (infFormMode === 'edit' && infTargetRegistro) {
        fd.append('archivos_eliminar', JSON.stringify(filesToDelete || []));
      }

      // Nuevos archivos
      const nuevos = (filesState || []).filter(f => f.fileObj);
      const archivosData = nuevos.map((f, i) => ({ index: i, tipo_doc: f.tipo_doc }));
      if (archivosData.length > 0) fd.append('archivos_data', JSON.stringify(archivosData));
      nuevos.forEach(f => fd.append('archivos', f.fileObj));

      if (infFormMode === 'edit' && infTargetRegistro) {
        await updateInformativo(infTargetRegistro.documento_id, fd);
        showToast('success', 'Acceso digital actualizado correctamente.');
      } else {
        await addInformativo(fd);
        showToast('success', estado === 'published' ? 'Acceso publicado.' : 'Borrador de acceso guardado.');
      }
      setIsInfFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al guardar el acceso digital.');
    } finally { setLoading(false); }
  };

  /* ── Previsión: ver / editar ── */
  const handleVerPrevision = async (id) => {
    try {
      setLoading(true);
      const detail = await getPrevisionDetail(id);
      // Aplanar el objeto: { tipo, seguro/afore, beneficiarios, archivos } → datos en raíz
      const flat = detail.tipo === 'seguro'
        ? { ...detail.seguro, tipo: 'seguro', beneficiarios: detail.beneficiarios || [], archivos: detail.archivos || [] }
        : { ...detail.afore, tipo: 'afore', archivos: detail.archivos || [] };
      setPreDetallePrevision(flat);
      setIsPreConsultaOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle de previsión.'); }
    finally { setLoading(false); }
  };

  const handleEditarPrevision = async (id) => {
    try {
      setLoading(true);
      const detail = await getPrevisionDetail(id);
      // Pasar el detail completo con la estructura { tipo, seguro/afore, beneficiarios, archivos }
      // que PrevisionFormModal ya sabe cómo leer en modo edición
      setPreTargetRegistro(detail);
      setPreFormMode('edit');
      setIsPreFormOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle de previsión.'); }
    finally { setLoading(false); }
  };

  const handleSavePrevision = async ({ subTipo, formSeg, formAfo, beneficiarios, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';
      const fd = new FormData();
      fd.append('estado_documento', targetState);
      fd.append('beneficiarios', JSON.stringify(beneficiarios));

      // Archivos a eliminar
      if (preFormMode === 'edit' && preTargetRegistro) {
        fd.append('archivos_eliminar', JSON.stringify(filesToDelete || []));
      }

      // Nuevos archivos
      const nuevos = (filesState || []).filter(f => f.fileObj);
      const archivosData = nuevos.map((f, i) => ({ index: i, tipo_doc: f.tipo_doc }));
      if (archivosData.length > 0) fd.append('archivos_data', JSON.stringify(archivosData));
      nuevos.forEach(f => fd.append('archivos', f.fileObj));

      if (subTipo === 'Seguro') {
        Object.entries(formSeg).forEach(([k, v]) => fd.append(k, v ?? ''));
        if (preFormMode === 'edit' && preTargetRegistro) {
          await updateSeguro(preTargetRegistro.seguro?.documento_id || preTargetRegistro.documento_id, fd);
          showToast('success', 'Póliza actualizada correctamente.');
        } else {
          await addSeguro(fd);
          showToast('success', estado === 'published' ? 'Póliza publicada.' : 'Borrador de póliza guardado.');
        }
      } else {
        Object.entries(formAfo).forEach(([k, v]) => fd.append(k, v ?? ''));
        if (preFormMode === 'edit' && preTargetRegistro) {
          await updateAfore(preTargetRegistro.afore?.documento_id || preTargetRegistro.documento_id, fd);
          showToast('success', 'AFORE actualizado correctamente.');
        } else {
          await addAfore(fd);
          showToast('success', estado === 'published' ? 'AFORE publicado.' : 'Borrador AFORE guardado.');
        }
      }
      setIsPreFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al guardar el registro de previsión.');
    } finally { setLoading(false); }
  };

  /* ── Testamento: ver / editar ── */
  const handleVerTestamento = async (id) => {
    try {
      setLoading(true);
      const detail = await getTestamentoDetail(id);
      setTestDetalleTestamento(detail);
      setIsTestConsultaOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle del testamento.'); }
    finally { setLoading(false); }
  };

  const handleEditarTestamento = async (id) => {
    try {
      setLoading(true);
      const detail = await getTestamentoDetail(id);
      setTestTargetRegistro(detail);
      setTestFormMode('edit');
      setIsTestFormOpen(true);
    } catch (err) { showToast('error', 'No se pudo cargar el detalle del testamento.'); }
    finally { setLoading(false); }
  };

  const handleSaveTestamento = async ({ form, herederos, albaceas, filesState, filesToDelete, estado }) => {
    try {
      setLoading(true);
      const targetState = estado === 'published' ? 'publicado' : 'borrador';

      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));
      fd.append('estado_documento', targetState);
      fd.append('herederos', JSON.stringify(herederos || []));
      fd.append('albaceas', JSON.stringify(albaceas || []));

      // Archivos a eliminar (edición)
      if (testFormMode === 'edit' && testTargetRegistro) {
        fd.append('archivos_eliminar', JSON.stringify(filesToDelete || []));
      }

      // Nuevos archivos (múltiples)
      const queued = (filesState || []).filter(f => f.fileObj);
      queued.forEach(f => fd.append('archivos', f.fileObj));

      if (testFormMode === 'edit' && testTargetRegistro) {
        const docId = testTargetRegistro.testamento?.documento_id
          || testTargetRegistro.documento_id
          || testTargetRegistro.id;
        await updateTestamento(docId, fd);
        showToast('success', 'Testamento actualizado correctamente.');
      } else {
        await addTestamento(fd);
        showToast('success', estado === 'published' ? 'Testamento publicado.' : 'Borrador guardado.');
      }

      setIsTestFormOpen(false);
      fetchDocumentos();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Error al guardar el testamento.');
    } finally { setLoading(false); }
  };

  const handleAgregar = () => {
    if (activeTab === 'Identidad') {
      setFormMode('add');
      setIdentidadTarget(null);
      setIsFormOpen(true);
    } else if (activeTab === 'Finanzas') {
      setFinFormMode('add');
      setFinTargetCuenta(null);
      setIsFinFormOpen(true);
    } else if (activeTab === 'Bienes') {
      setBienesFormMode('add');
      setBienTargetRegistro(null);
      setIsBienesFormOpen(true);
    } else if (activeTab === 'Fiscal') {
      setFisFormMode('add');
      setFisTargetRegistro(null);
      setIsFisFormOpen(true);
    } else if (activeTab === 'Informativos') {
      setInfFormMode('add');
      setInfTargetRegistro(null);
      setIsInfFormOpen(true);
    } else if (activeTab === 'Proteccion') {
      setPreFormMode('add');
      setPreTargetRegistro(null);
      setIsPreFormOpen(true);
    } else if (activeTab === 'Testamento') {
      setTestFormMode('add');
      setTestTargetRegistro(null);
      setIsTestFormOpen(true);
    } else {
      setIsVaultOpen(true);
    }
  };

  return (
    <div className="documentos-container">
      <Sidebar onLogout={handleLogout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="documentos-main-content">

        {/* HEADER SUPERIOR */}
        <header className="doc-header">
          <div className="header-left">
            <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <Menu size={22} />
            </button>
            <h1>Documentos</h1>
          </div>
          <div className="header-actions">
            <NotificacionesBell />
            <div className="topbar-avatar" onClick={() => navigate('/perfil')} title="Ver Perfil" style={{ cursor: 'pointer' }}>
              <User size={20} />
            </div>
          </div>
        </header>

        {/* CONTENEDOR PRINCIPAL */}
        <main className="doc-main-panel">
          <div className="doc-card">

            {/* BUSCADOR Y BOTÓN AGREGAR */}
            <div className="doc-toolbar">
              <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  placeholder="Buscar"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              {/* Botón dinámico */}
              <button
                onClick={handleAgregar}
                className="upload-global-btn"
              >
                <Plus size={16} /> Añadir
              </button>
            </div>

            {/* SUBMENÚ DE CATEGORÍAS */}
            <div className="tabs-container">
              {categorias.map(cat => {
                const isActive = activeTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveTab(cat.id)}
                    className={`tab-btn ${isActive ? 'active' : ''}`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* TABLA */}
            <div className="table-wrapper">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Nombre del Documento</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                        Cargando...
                      </td>
                    </tr>
                  ) : documentosFiltrados.length > 0 ? (
                    documentosFiltrados.map((doc, idx) => (
                      <tr key={`${activeTab}_${doc.documento_id || doc.id}_${idx}`} className="doc-row">
                        <td className="doc-name">{getNombreRegistro(doc, activeTab)}</td>
                        <td className="doc-category">{activeTab === 'Bienes' ? getCategoryLabel('Bienes', doc) : (categorias.find(c => c.id === activeTab)?.label || activeTab)}</td>
                        <td>
                          <span
                            className={`status-badge ${getEstadoBadge(doc)}`}
                            title="Estado del documento"
                            style={{ border: 'none' }}
                          >
                            {getEstadoLabel(doc)}
                          </span>
                        </td>
                        <td>
                          <div className="actions-wrapper">
                            {activeTab === 'Identidad' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => { setIdentidadTarget(doc); setFormMode('edit'); setIsFormOpen(true); }}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver Expediente" onClick={() => { setIdentidadTarget(doc); setIsConsultaOpen(true); }}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            {activeTab === 'Finanzas' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarFinanza(doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver Detalle" onClick={() => handleVerFinanza(doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            {activeTab === 'Bienes' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarBien(doc.documento_id || doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver" onClick={() => handleVerBien(doc.documento_id || doc.id)}>
                                  <Eye size={16} />
                                </button>
                                {((doc.tipo_bien === 'INMUEBLE' && Array.isArray(doc.servicios) ? doc.servicios.length > 0 : typeof doc.servicios === 'string' && doc.servicios.length > 2) ||
                                  (doc.tipo_bien === 'MUEBLE' && Array.isArray(doc.obligaciones) ? doc.obligaciones.length > 0 : typeof doc.obligaciones === 'string' && doc.obligaciones.length > 2)) && (
                                    <button className="action-btn servicios" title="Subir recibos / servicios" onClick={() => handleAgregarServicio(doc)}>
                                      <Receipt size={16} />
                                    </button>
                                  )}
                              </>
                            )}
                            {activeTab === 'Fiscal' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarFiscal(doc.documento_id || doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver" onClick={() => handleVerFiscal(doc.documento_id || doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            {activeTab === 'Informativos' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarInformativo(doc.documento_id || doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver" onClick={() => handleVerInformativo(doc.documento_id || doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            {activeTab === 'Proteccion' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarPrevision(doc.documento_id || doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver" onClick={() => handleVerPrevision(doc.documento_id || doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            {activeTab === 'Testamento' && (
                              <>
                                <button className="action-btn" title="Editar" onClick={() => handleEditarTestamento(doc.documento_id || doc.id)}>
                                  <Edit3 size={16} />
                                </button>
                                <button className="action-btn" title="Ver" onClick={() => handleVerTestamento(doc.documento_id || doc.id)}>
                                  <Eye size={16} />
                                </button>
                              </>
                            )}
                            <button className="action-btn delete" title="Eliminar" onClick={() => handleDeleteRegistro(doc.documento_id || doc.id)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
                        No se encontraron registros de {categorias.find(c => c.id === activeTab)?.label || activeTab}.
                        {activeTab === 'Identidad' && ' Haz clic en "Subir documento" para iniciar.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINACIÓN */}
            <div className="pagination-container">
              <button className="pagination-arrow">
                <ChevronLeft size={18} />
              </button>
              <button className="page-btn active">1</button>
              <button className="pagination-arrow">
                <ChevronRight size={18} />
              </button>
            </div>

          </div>
        </main>

        {/* MODALES CONFIGURADOS CON MANEJADORES DE VISTA PREVIA INTERNA */}
        <IdentidadConsultaModal
          isOpen={isConsultaOpen}
          onClose={() => setIsConsultaOpen(false)}
          documentos={identidadTarget?.archivos || []}
          expedienteTitulo={identidadTarget?.titulo}
          nombrePadre={identidadTarget?.nombre_padre}
          nombreMadre={identidadTarget?.nombre_madre}
          onPreviewCustom={handleOpenInternalPreview}
          onEdit={() => {
            setIsConsultaOpen(false);
            setFormMode('edit');
            setIsFormOpen(true);
          }}
        />

        <IdentidadFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          expedienteInicial={formMode === 'edit' ? identidadTarget : null}
          onSave={handleSaveExpediente}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <VaultFormModal
          isOpen={isVaultOpen}
          onClose={() => setIsVaultOpen(false)}
          categoria={activeTab}
          documentosExistentes={documentos}
          onSaved={() => {
            showToast('success', 'Registro guardado correctamente.');
            fetchDocumentos();
          }}
        />

        {/* VISOR SUB-MODAL GENÉRICO EMBEBIDO */}
        <FilePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          fileData={previewData}
        />

        {/* MODALES DE FINANZAS */}
        <FinanzasFormModal
          isOpen={isFinFormOpen}
          onClose={() => setIsFinFormOpen(false)}
          cuentaInicial={finTargetCuenta}
          onSave={handleSaveFinanzas}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <FinanzasConsultaModal
          isOpen={isFinConsultaOpen}
          onClose={() => setIsFinConsultaOpen(false)}
          cuentaDetalle={finDetalleCuenta}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODALES DE BIENES */}
        <PatrimonioFormModal
          isOpen={isBienesFormOpen}
          onClose={() => setIsBienesFormOpen(false)}
          bienInicial={bienesFormMode === 'edit' ? bienTargetRegistro : null}
          onSave={handleSaveBienes}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <PatrimonioConsultaModal
          isOpen={isBienesConsultaOpen}
          onClose={() => setIsBienesConsultaOpen(false)}
          bienDetalle={bienDetalle}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODAL DE SERVICIOS */}
        <ServiciosModal
          isOpen={isServiciosOpen}
          onClose={() => setIsServiciosOpen(false)}
          bien={serviciosTargetBien}
          servicioInicial={serviciosTargetServicio}
          onSave={handleSaveServicio}
        />

        {/* MODALES DE FISCAL */}
        <FiscalFormModal
          isOpen={isFisFormOpen}
          onClose={() => setIsFisFormOpen(false)}
          registroInicial={fisFormMode === 'edit' ? fisTargetRegistro : null}
          onSave={handleSaveFiscal}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <FiscalConsultaModal
          isOpen={isFisConsultaOpen}
          onClose={() => setIsFisConsultaOpen(false)}
          fiscalDetalle={fisDetalleFiscal}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODALES DE INFORMATIVOS */}
        <InformativosFormModal
          isOpen={isInfFormOpen}
          onClose={() => setIsInfFormOpen(false)}
          registroInicial={infFormMode === 'edit' ? infTargetRegistro : null}
          onSave={handleSaveInformativo}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <InformativosConsultaModal
          isOpen={isInfConsultaOpen}
          onClose={() => setIsInfConsultaOpen(false)}
          informativoDetalle={infDetalleInformativo}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODALES DE PREVISIÓN */}
        <PrevisionFormModal
          isOpen={isPreFormOpen}
          onClose={() => setIsPreFormOpen(false)}
          registroInicial={preFormMode === 'edit' ? preTargetRegistro : null}
          onSave={handleSavePrevision}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <PrevisionConsultaModal
          isOpen={isPreConsultaOpen}
          onClose={() => setIsPreConsultaOpen(false)}
          previsionDetalle={preDetallePrevision}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODALES DE TESTAMENTO */}
        <TestamentoFormModal
          isOpen={isTestFormOpen}
          onClose={() => setIsTestFormOpen(false)}
          registroInicial={testFormMode === 'edit' ? testTargetRegistro : null}
          onSave={handleSaveTestamento}
          onPreviewCustom={handleOpenInternalPreview}
        />

        <TestamentoConsultaModal
          isOpen={isTestConsultaOpen}
          onClose={() => setIsTestConsultaOpen(false)}
          testamentoDetalle={testDetalleTestamento}
          onPreviewCustom={handleOpenInternalPreview}
        />

        {/* MODAL DE CONFIRMACIÓN ESTILIZADO */}
        {confirmModal.isOpen && (
          <div className="fin-c-overlay" style={{ zIndex: 1200 }}>
            <div className="fin-c-container" style={{ width: '420px', padding: '24px', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                  {confirmModal.title}
                </h3>
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#94a3b8' }}
                >
                  <X size={18} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
                {confirmModal.message}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  className="fin-btn-draft"
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Cancelar
                </button>
                <button
                  className="fin-btn-publish"
                  onClick={confirmModal.onConfirm}
                  style={{ padding: '8px 16px', fontSize: '0.85rem', backgroundColor: '#ef4444' }}
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}


      </div>
    </div>
  );
};

export default DocumentosPage;