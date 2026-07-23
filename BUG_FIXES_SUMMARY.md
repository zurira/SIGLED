# Bug Fixes Summary - SIGLED Documentos Module

## Issues Reported
1. ❌ **Duplicate Key Error**: "Encountered two children with the same key, `1`" when viewing Patrimonio and later sections
2. ❌ **Data Not Loading in Edit Mode**: When clicking Edit button on Patrimonio+ sections, FormModal opens but no data is shown
3. ❌ **Missing Data in ConsultaModals**: ConsultaModals show incomplete information and no attached documents
4. ❌ **Edit Button Calling Wrong Handler**: Edit button opens ConsultaModal instead of FormModal for Patrimonio

## Root Causes Identified

### 1. Duplicate Key Error
**Root Cause**: Table rendering used `key={doc.id || idx}` which causes collisions when combining arrays (immuebles+muebles have separate id sequences, both start at 1).

**Location**: `DocumentosPage.jsx` line 927

**Fix**: Change key generation to include active tab and index
```javascript
// BEFORE
key={doc.id || idx}

// AFTER
key={`${activeTab}_${doc.documento_id || doc.id}_${idx}`}
```

### 2. Edit Buttons Not Working for Patrimonio+
**Root Cause**: Edit buttons called wrong handlers
- Patrimonio: Both Ver and Editar called `handleVerBien()`
- Missing: `handleEditarBien()` handler was never created

**Location**: `DocumentosPage.jsx` lines 969-971

**Fixes**:
1. Created `handleEditarBien()` handler for Patrimonio
2. Corrected Edit button to call `handleEditarBien()` instead of `handleVerBien()`

### 3. Data Not Loading in FormModals
**Root Cause**: useEffect dependencies didn't include the initial data prop, so when data changed but isOpen stayed true, useEffect didn't re-run.

**Example issue**:
```javascript
// BEFORE - breaks when data changes but isOpen is true
useEffect(() => {
  if (!isOpen) return;
  if (isEditMode && bienInicial) {
    setForm({...bienInicial...});
  }
}, [isOpen]); // ← missing bienInicial

// AFTER - re-runs when bienInicial changes
useEffect(() => {
  if (!isOpen) return;
  if (isEditMode && bienInicial) {
    setForm({...bienInicial...});
  }
}, [isOpen, bienInicial]); // ← added bienInicial
```

**Location**: 6 FormModal files updated:
1. `PatrimonioFormModal.jsx` - added `bienInicial`
2. `FiscalFormModal.jsx` - added `registroInicial`
3. `InformativosFormModal.jsx` - added `registroInicial`
4. `PrevisionFormModal.jsx` - added `registroInicial`
5. `TestamentoFormModal.jsx` - added `registroInicial`
6. `FinanzasFormModal.jsx` - added `cuentaInicial`

### 4. ConsultaModals Missing Documents and Data
**Root Cause**: Backend endpoints not returning `archivos` array

**Example**:
```javascript
// BEFORE - bienes.service.js
async function obtener(documentoId, usuarioId) {
  const bien = await bienesModel.obtenerBienPorDocumento(documentoId);
  return bien; // ← no archivos!
}

// AFTER
async function obtener(documentoId, usuarioId) {
  const bien = await bienesModel.obtenerBienPorDocumento(documentoId);
  const archivos = await documentoModel.listarArchivos(documentoId); // ← new function
  return { ...bien, archivos }; // ← includes archivos
}
```

**Locations**: Backend service and model updates:
1. `documento.model.js` - added `listarArchivos()` function
2. `bienes.service.js` - updated `obtener()` to return archivos
3. `fiscal.service.js` - updated `obtener()` to return archivos
4. `informativos.service.js` - updated `obtener()` to return archivos
5. `prevision.service.js` - updated `obtener()` to return archivos for both seguro and afore
6. `testamento.service.js` - updated `obtener()` to return archivos

## Files Modified

### Frontend
- ✅ `frontend/src/pages/DocumentosPage.jsx`
  - Fixed table key generation (line 927)
  - Created `handleEditarBien()` handler
  - Fixed Patrimonio edit button (line 970)

- ✅ `frontend/src/components/documentos/PatrimonioFormModal.jsx`
  - Added `bienInicial` to useEffect dependencies

- ✅ `frontend/src/components/documentos/FiscalFormModal.jsx`
  - Added `registroInicial` to useEffect dependencies

- ✅ `frontend/src/components/documentos/InformativosFormModal.jsx`
  - Added `registroInicial` to useEffect dependencies

- ✅ `frontend/src/components/documentos/PrevisionFormModal.jsx`
  - Added `registroInicial` to useEffect dependencies

- ✅ `frontend/src/components/documentos/TestamentoFormModal.jsx`
  - Added `registroInicial` to useEffect dependencies

- ✅ `frontend/src/components/documentos/FinanzasFormModal.jsx`
  - Added `cuentaInicial` to useEffect dependencies

### Backend
- ✅ `backend/src/models/documento.model.js`
  - Added `listarArchivos(documentoId)` function to retrieve all files for a document

- ✅ `backend/src/services/bienes.service.js`
  - Updated `obtener()` to return archivos array

- ✅ `backend/src/services/fiscal.service.js`
  - Updated `obtener()` to return archivos array

- ✅ `backend/src/services/informativos.service.js`
  - Updated `obtener()` to return archivos array

- ✅ `backend/src/services/prevision.service.js`
  - Updated `obtener()` to return archivos for both seguro and afore types

- ✅ `backend/src/services/testamento.service.js`
  - Updated `obtener()` to return archivos array

## Testing Checklist

After these fixes, test the following:

### Patrimonio Section
- [ ] Click "Ver" on an inmueble/mueble → ConsultaModal opens with all data and documents
- [ ] Click "Editar" on an inmueble/mueble → FormModal opens with pre-loaded data
- [ ] Edit data and save → Changes persist
- [ ] No duplicate key error in console

### Fiscal Section
- [ ] Click "Ver" → FiscalConsultaModal opens with all data including documents
- [ ] Click "Editar" → FiscalFormModal opens with pre-loaded data
- [ ] Modify and save → Changes persist

### Informativos Section
- [ ] Click "Ver" → InformativosConsultaModal opens with documents
- [ ] Click "Editar" → FormModal loads with data
- [ ] Edit and save works

### Previsión Section
- [ ] Both Seguro and AFORE types load correctly when editing
- [ ] Documents display in ConsultaModal
- [ ] No console errors

### Testamento Section
- [ ] Data loads in edit mode
- [ ] ConsultaModal shows all documents
- [ ] Edit/save works correctly

## Verification

All fixes have been applied. Ready for:
1. ✅ Backend startup (npm run start in backend)
2. ✅ Frontend build (npm run dev in frontend)
3. ✅ Manual testing of all sections
4. ✅ Console inspection for React warnings/errors

---

**Date Fixed**: July 21, 2026
**Status**: Ready for Testing
