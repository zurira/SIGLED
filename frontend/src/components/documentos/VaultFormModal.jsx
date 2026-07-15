// ============================================================
// VaultFormModal — Modal genérico para todas las categorías de bóveda
// Renderiza dinámicamente el formulario correcto según `categoria`
// ============================================================
import React, { useState } from 'react';
import { X, Save, Loader } from 'lucide-react';
import FinanzasForm from '../VaultForms/FinanzasForm';
import BienesForm from '../VaultForms/BienesForm';
import FiscalForm from '../VaultForms/FiscalForm';
import InformativosForm from '../VaultForms/InformativosForm';
import PrevisionForm from '../VaultForms/PrevisionForm';
import TestamentoForm from '../VaultForms/TestamentoForm';
import {
  addFinanza,
  addInmueble,
  addMueble,
  addFiscal,
  addInformativo,
  addSeguro,
  addAfore,
  addTestamento,
} from '../../services/documentos.service';
import '../../css/VaultFormModal.css';

/* ──────────────────────────────────────────────────────────
   Helpers: estado inicial por categoría
────────────────────────────────────────────────────────── */
const initialFinanzas = () => ({
  tipo_cuenta_id: '1',
  banco: '',
  numero_cuenta: '',
  clabe: '',
  correo_asociado: '',
  telefono_asociado: '',
  usuario_movil: '',
  contrasena_movil: '',
  usuario_pc: '',
  contrasena_pc: '',
  tarjeta_debito_num: '',
  tarjeta_debito_vence: '',
  tarjeta_credito_num: '',
  tarjeta_credito_vence: '',
});

const initialBienes = () => ({
  tipo_bien: 'INMUEBLE',
  tipo_bienes_inmuebles: '',
  tipo_bienes_muebles: '',
  nombre: '',
  descripcion: '',
  valor_estimado: '',
  estado: '',
  localidad: '',
  calle: '',
  numero: '',
  indicaciones: '',
  marca: '',
  modelo: '',
  anio: '',
  placas: '',
  numero_serie: '',
  color: '',
});

const initialFiscal = () => ({
  tipo_persona: 'FISICA',
  rfc: '',
  contrasena_ciec: '',
  direccion_fiscal: '',
  efirma_llave: '',
  efirma_expira: '',
  obligaciones_fiscales: '',
  cfdis_recurrentes: '',
  representante_legal: '',
  razon_social: '',
  acta_constitutiva_num: '',
});

const initialInformativos = () => ({
  titulo: '',
  url_acceso: '',
  usuario: '',
  contrasena: '',
  descripcion: '',
});

const initialPrevision = () => ({
  // Seguro
  tipo_seguro: 'VIDA',
  aseguradora: '',
  numero_poliza: '',
  monto_cobertura: '',
  prima: '',
  periodo_pago: 'MENSUAL',
  fecha_inicio: '',
  fecha_fin: '',
  // AFORE
  afore_nombre: '',
  nss: '',
  curp_afore: '',
  subcuenta_retiro: '',
  subcuenta_vivienda: '',
  saldo_estimado: '',
});

const initialTestamento = () => ({
  tipo_testamento: 'PUBLICO_ABIERTO',
  notario_nombre: '',
  notaria_numero: '',
  lugar_firma: '',
  fecha_firma: '',
  instrumento_numero: '',
  notas: '',
});

/* ──────────────────────────────────────────────────────────
   MAIN COMPONENT
────────────────────────────────────────────────────────── */
const VaultFormModal = ({ isOpen, onClose, onSaved, categoria, documentosExistentes = [] }) => {
  // ── Estado de formularios ────────────────────────────
  const [finanzasForm, setFinanzasForm] = useState(initialFinanzas());
  const [beneficiariosFinanzas, setBeneficiariosFinanzas] = useState([]);
  const [inversionesFinanzas, setInversionesFinanzas] = useState([]);

  const [bienesForm, setBienesForm] = useState(initialBienes());
  const [bienesFile, setBienesFile] = useState(null);
  const [bienesSucesores, setBienesSucesores] = useState([]);

  const [fiscalForm, setFiscalForm] = useState(initialFiscal());

  const [informativosForm, setInformativosForm] = useState(initialInformativos());

  const [previsionForm, setPrevisionForm] = useState(initialPrevision());
  const [previsionSubTipo, setPrevisionSubTipo] = useState('Seguro'); // 'Seguro' | 'Afore'
  const [beneficiariosPrevision, setBeneficiariosPrevision] = useState([]);
  const [previsionFile, setPrevisionFile] = useState(null);

  const [testamentoForm, setTestamentoForm] = useState(initialTestamento());
  const [herederos, setHerederos] = useState([]);
  const [albaceas, setAlbaceas] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  /* ── Reset al abrir ── */
  React.useEffect(() => {
    if (isOpen) {
      setFinanzasForm(initialFinanzas());
      setBeneficiariosFinanzas([]);
      setInversionesFinanzas([]);
      setBienesForm(initialBienes());
      setBienesFile(null);
      setBienesSucesores([]);
      setFiscalForm(initialFiscal());
      setInformativosForm(initialInformativos());
      setPrevisionForm(initialPrevision());
      setPrevisionSubTipo('Seguro');
      setBeneficiariosPrevision([]);
      setPrevisionFile(null);
      setTestamentoForm(initialTestamento());
      setHerederos([]);
      setAlbaceas([]);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  /* ── Handlers de guardado por categoría ── */

  const handleSaveFinanzas = async () => {
    const fd = new FormData();
    fd.append('tipo_cuenta_id', finanzasForm.tipo_cuenta_id);
    fd.append('banco', finanzasForm.banco);
    fd.append('numero_cuenta', finanzasForm.numero_cuenta);
    fd.append('clabe', finanzasForm.clabe);
    fd.append('correo_asociado', finanzasForm.correo_asociado);
    fd.append('telefono_asociado', finanzasForm.telefono_asociado);
    fd.append('usuario_movil', finanzasForm.usuario_movil || '');
    fd.append('contrasena_movil', finanzasForm.contrasena_movil || '');
    fd.append('usuario_pc', finanzasForm.usuario_pc || '');
    fd.append('contrasena_pc', finanzasForm.contrasena_pc || '');
    fd.append('tarjeta_debito_num', finanzasForm.tarjeta_debito_num || '');
    fd.append('tarjeta_debito_vence', finanzasForm.tarjeta_debito_vence || '');
    fd.append('tarjeta_credito_num', finanzasForm.tarjeta_credito_num || '');
    fd.append('tarjeta_credito_vence', finanzasForm.tarjeta_credito_vence || '');
    fd.append('beneficiarios', JSON.stringify(beneficiariosFinanzas));
    fd.append('inversiones', JSON.stringify(inversionesFinanzas));
    await addFinanza(fd);
  };

  const handleSaveBienes = async () => {
    const fd = new FormData();
    Object.entries(bienesForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    if (bienesFile) fd.append('archivo', bienesFile);
    fd.append('sucesores', JSON.stringify(bienesSucesores));
    if (bienesForm.tipo_bien === 'INMUEBLE') {
      await addInmueble(fd);
    } else {
      await addMueble(fd);
    }
  };

  const handleSaveFiscal = async () => {
    const fd = new FormData();
    Object.entries(fiscalForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    await addFiscal(fd);
  };

  const handleSaveInformativos = async () => {
    const fd = new FormData();
    Object.entries(informativosForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    await addInformativo(fd);
  };

  const handleSavePrevision = async () => {
    const fd = new FormData();
    Object.entries(previsionForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    fd.append('beneficiarios', JSON.stringify(beneficiariosPrevision));
    if (previsionFile) fd.append('poliza_archivo', previsionFile);
    if (previsionSubTipo === 'Seguro') {
      await addSeguro(fd);
    } else {
      await addAfore(fd);
    }
  };

  const handleSaveTestamento = async () => {
    const fd = new FormData();
    Object.entries(testamentoForm).forEach(([k, v]) => fd.append(k, v ?? ''));
    fd.append('herederos', JSON.stringify(herederos));
    fd.append('albaceas', JSON.stringify(albaceas));
    await addTestamento(fd);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      switch (categoria) {
        case 'Finanzas':     await handleSaveFinanzas();     break;
        case 'Patrimonio':   await handleSaveBienes();       break;
        case 'Fiscal':       await handleSaveFiscal();       break;
        case 'Informativos': await handleSaveInformativos(); break;
        case 'Proteccion':   await handleSavePrevision();    break;
        case 'Testamento':   await handleSaveTestamento();   break;
        default: break;
      }
      onSaved?.();
      onClose();
    } catch (err) {
      console.error('Error al guardar en VaultFormModal:', err);
      setError(err?.response?.data?.message || 'Ocurrió un error al guardar.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Etiquetas ── */
  const LABELS = {
    Finanzas:     'Nueva Cuenta Financiera',
    Patrimonio:   'Nuevo Bien',
    Fiscal:       'Nuevo Registro Fiscal',
    Informativos: 'Nuevo Acceso Digital',
    Proteccion:   'Nueva Póliza / AFORE',
    Testamento:   'Nuevo Testamento',
  };

  return (
    <div className="vfm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="vfm-panel">
        {/* Header */}
        <div className="vfm-header">
          <h2 className="vfm-title">{LABELS[categoria] || 'Agregar registro'}</h2>
          <button className="vfm-close-btn" onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        {/* Sub-tipo selector para Previsión */}
        {categoria === 'Proteccion' && (
          <div className="vfm-subtipo-row">
            <button
              type="button"
              className={`vfm-subtipo-btn ${previsionSubTipo === 'Seguro' ? 'active' : ''}`}
              onClick={() => setPrevisionSubTipo('Seguro')}
            >
              Seguro
            </button>
            <button
              type="button"
              className={`vfm-subtipo-btn ${previsionSubTipo === 'Afore' ? 'active' : ''}`}
              onClick={() => setPrevisionSubTipo('Afore')}
            >
              AFORE
            </button>
          </div>
        )}

        {/* Formulario dinámico */}
        <form onSubmit={handleSubmit} className="vfm-body">
          <div className="vfm-scroll-area">
            {categoria === 'Finanzas' && (
              <FinanzasForm
                form={finanzasForm}
                setForm={setFinanzasForm}
                beneficiarios={beneficiariosFinanzas}
                setBeneficiarios={setBeneficiariosFinanzas}
                inversiones={inversionesFinanzas}
                setInversiones={setInversionesFinanzas}
              />
            )}
            {categoria === 'Patrimonio' && (
              <BienesForm
                form={bienesForm}
                setForm={setBienesForm}
                fileToUpload={bienesFile}
                onFileChange={(e) => setBienesFile(e.target.files[0])}
                sucesores={bienesSucesores}
                setSucesores={setBienesSucesores}
              />
            )}
            {categoria === 'Fiscal' && (
              <FiscalForm
                form={fiscalForm}
                setForm={setFiscalForm}
                documentosExistentes={documentosExistentes}
              />
            )}
            {categoria === 'Informativos' && (
              <InformativosForm
                form={informativosForm}
                setForm={setInformativosForm}
              />
            )}
            {categoria === 'Proteccion' && (
              <PrevisionForm
                form={previsionForm}
                setForm={setPrevisionForm}
                subTipo={previsionSubTipo}
                beneficiarios={beneficiariosPrevision}
                setBeneficiarios={setBeneficiariosPrevision}
                fileToUpload={previsionFile}
                onFileChange={setPrevisionFile}
              />
            )}
            {categoria === 'Testamento' && (
              <TestamentoForm
                form={testamentoForm}
                setForm={setTestamentoForm}
                herederos={herederos}
                setHerederos={setHerederos}
                albaceas={albaceas}
                setAlbaceas={setAlbaceas}
              />
            )}
          </div>

          {error && <p className="vfm-error">{error}</p>}

          {/* Footer */}
          <div className="vfm-footer">
            <button type="button" className="vfm-btn-cancel" onClick={onClose} disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className="vfm-btn-save" disabled={loading}>
              {loading ? <Loader size={16} className="vfm-spinner" /> : <Save size={16} />}
              {loading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VaultFormModal;
