# Quick Start Testing Guide

## What Was Fixed

All critical bugs preventing Patrimonio, Fiscal, Informativos, Previsión, and Testamento sections from working have been fixed:

1. ✅ Duplicate React key error resolved
2. ✅ Edit buttons now open FormModals with data
3. ✅ ConsultaModals display all documents
4. ✅ Backend returns complete data with file attachments

## How to Test

### Step 1: Restart Backend
```powershell
cd c:\Users\Zradd\Desktop\SIGLED\backend
npm run start
```

Wait for: `Connection successful!` message

### Step 2: Restart Frontend
```powershell
cd c:\Users\Zradd\Desktop\SIGLED\frontend
npm run dev
```

Wait for: `VITE v... ready in ...ms`

### Step 3: Open in Browser
```
http://localhost:5173
```

### Step 4: Run Test Scenarios

#### Test Patrimonio Section
1. Navigate to "Patrimonio" tab
2. **Add new bien**: Click "Agregar" → PatrimonioFormModal opens
   - Fill in details (type, location for inmueble or specs for mueble)
   - Upload a file (PDF/JPG)
   - Save
   - Verify it appears in table

3. **View details**: Click eye icon → PatrimonioConsultaModal opens
   - Should show all property details
   - Should show attached documents with "Ver" button
   - Click "Ver" on document → File preview opens

4. **Edit existing**: Click edit icon → PatrimonioFormModal opens
   - **CRITICAL**: Verify form is pre-filled with existing data
   - Modify a field
   - Save and verify changes persist

5. **Check console**: Press F12 → No "duplicate key" errors should appear

#### Test Fiscal Section
Repeat steps from Patrimonio for Fiscal tab:
1. Add new → FiscalFormModal should open empty
2. View → FiscalConsultaModal shows data + documents
3. Edit → FiscalFormModal loads with pre-filled data
4. Console should be clean

#### Test Informativos Section
Same as above but for Informativos tab

#### Test Previsión Section
Same pattern for both Seguro and AFORE types

#### Test Testamento Section
Same pattern for Testamento

## Expected Behavior

### ✅ Correct Behavior
- All modals open properly
- Edit mode shows pre-loaded data
- ConsultaModals show complete information
- Documents display in all ConsultaModals
- No console errors
- Buttons work as expected

### ❌ Issues to Watch For
- Modals open but data fields are empty (useEffect issue)
- Duplicate key error in console (key generation issue)
- Edit button opens ConsultaModal instead of FormModal
- Files don't show in ConsultaModal
- Slow performance or network errors

## Troubleshooting

### If ConsultaModal shows no documents:
- Check browser DevTools Network tab
- Verify API response includes `archivos` array
- Check backend server logs for errors

### If FormModal opens empty on edit:
- Open DevTools → Network tab
- Click edit button
- Check the GET request response
- Should include all field values

### If you see "duplicate key" error:
- Check browser console for full error
- Should be fixed now but verify by opening Patrimonio section
- Should NOT see this error anymore

### If something else breaks:
1. Check browser console (F12)
2. Check backend server logs
3. Verify API endpoints are responding
4. Try restarting both frontend and backend

## Files Modified

### Frontend (7 files)
- DocumentosPage.jsx - Fixed key generation, added handlers
- PatrimonioFormModal.jsx - Fixed useEffect
- FiscalFormModal.jsx - Fixed useEffect
- InformativosFormModal.jsx - Fixed useEffect
- PrevisionFormModal.jsx - Fixed useEffect
- TestamentoFormModal.jsx - Fixed useEffect
- FinanzasFormModal.jsx - Fixed useEffect

### Backend (6 files)
- documento.model.js - Added listarArchivos()
- bienes.service.js - Added archivos to response
- fiscal.service.js - Added archivos to response
- informativos.service.js - Added archivos to response
- prevision.service.js - Added archivos to response
- testamento.service.js - Added archivos to response

## Success Criteria

✅ All tests pass when:
1. No duplicate key errors in console
2. Edit buttons open FormModals with pre-filled data
3. ConsultaModals show all documents
4. File preview works in ConsultaModals
5. Edit/Save roundtrip works
6. No network errors
7. All 5 sections (Patrimonio, Fiscal, Informativos, Previsión, Testamento) work identically to Finanzas

## Timeline
- Expected completion: Immediate (changes are simple data flow fixes)
- No database migration needed
- No ENV variable changes needed

---

**Status**: Ready for testing
**Date**: July 21, 2026
