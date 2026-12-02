import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatBDT, formatNumber } from '../../utils/formatters';
import {
  validatePositive,
  validateNonNegative,
  extractApiErrors,
} from '../../utils/validators';
import {
  Layers,
  Building,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ToastBanner from '../../components/common/ToastBanner';

export default function AdminDirectory() {
  const { isSuperAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('units'); // 'units' or 'floors'
  const [units, setUnits] = useState([]);
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Filters for units
  const [filterFloor, setFilterFloor] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [searchUnit, setSearchUnit] = useState('');

  // Modals state
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [unitErrors, setUnitErrors] = useState({});
  const [unitForm, setUnitForm] = useState({
    unit_no: '',
    floor_id: '',
    unit_type: 'Office Suite',
    size_sqft: '',
    base_rent_bdt: '',
    cam_rate_per_sqft: '15.00',
    status: 'Vacant',
  });

  const [showFloorModal, setShowFloorModal] = useState(false);
  const [editingFloor, setEditingFloor] = useState(null);
  const [floorErrors, setFloorErrors] = useState({});
  const [floorForm, setFloorForm] = useState({
    level_name: '',
    zone_type: 'Corporate Office',
    block_code: '',
    description: '',
  });

  // Delete confirmation dialog state
  const [deleteDialog, setDeleteDialog] = useState(null); // { type: 'unit' | 'floor', target }
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [unitsRes, floorsRes] = await Promise.all([
        api.get('/units'),
        api.get('/floors'),
      ]);
      setUnits(unitsRes.data?.units?.data || unitsRes.data?.units || []);
      setFloors(floorsRes.data?.floors || []);
    } catch (err) {
      console.error(err);
      notify('error', 'Failed to load directory records from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const notify = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  // ----------------------------------------------------
  // Unit Handlers
  // ----------------------------------------------------
  const handleOpenUnitModal = (unit = null) => {
    setUnitErrors({});
    if (unit) {
      setEditingUnit(unit);
      setUnitForm({
        unit_no: unit.unit_no,
        floor_id: unit.floor_id,
        unit_type: unit.unit_type,
        size_sqft: unit.size_sqft,
        base_rent_bdt: unit.base_rent_bdt,
        cam_rate_per_sqft: unit.cam_rate_per_sqft,
        status: unit.status,
      });
    } else {
      setEditingUnit(null);
      setUnitForm({
        unit_no: '',
        floor_id: floors[0]?.id || '',
        unit_type: 'Office Suite',
        size_sqft: '',
        base_rent_bdt: '',
        cam_rate_per_sqft: '15.00',
        status: 'Vacant',
      });
    }
    setShowUnitModal(true);
  };

  const handleSaveUnit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!String(unitForm.unit_no || '').trim()) errs.unit_no = 'Unit number is required.';
    if (!unitForm.floor_id) errs.floor_id = 'Floor level is required.';
    const sizeErr = validatePositive(unitForm.size_sqft, 'Unit size (Sq. Ft.)', 1);
    if (sizeErr) errs.size_sqft = sizeErr;
    const rentErr = validateNonNegative(unitForm.base_rent_bdt, 'Base monthly rent', true);
    if (rentErr) errs.base_rent_bdt = rentErr;
    const camErr = validateNonNegative(unitForm.cam_rate_per_sqft, 'CAM rate', false);
    if (camErr) errs.cam_rate_per_sqft = camErr;

    if (Object.keys(errs).length > 0) {
      setUnitErrors(errs);
      notify('error', Object.values(errs)[0]);
      return;
    }

    try {
      if (editingUnit) {
        await api.put(`/units/${editingUnit.id}`, unitForm);
        notify('success', `Unit ${unitForm.unit_no} updated successfully.`);
      } else {
        await api.post('/units', unitForm);
        notify('success', `Unit ${unitForm.unit_no} created successfully.`);
      }
      setShowUnitModal(false);
      fetchData();
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Error saving unit.');
      setUnitErrors((prev) => ({ ...prev, ...fieldErrors }));
      notify('error', message);
    }
  };

  // ----------------------------------------------------
  // Floor Handlers
  // ----------------------------------------------------
  const handleOpenFloorModal = (floor = null) => {
    setFloorErrors({});
    if (floor) {
      setEditingFloor(floor);
      setFloorForm({
        level_name: floor.level_name,
        zone_type: floor.zone_type,
        block_code: floor.block_code || '',
        description: floor.description || '',
      });
    } else {
      setEditingFloor(null);
      setFloorForm({
        level_name: '',
        zone_type: 'Corporate Office',
        block_code: '',
        description: '',
      });
    }
    setShowFloorModal(true);
  };

  const handleSaveFloor = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!String(floorForm.level_name || '').trim()) errs.level_name = 'Level / floor name is required.';
    if (Object.keys(errs).length > 0) {
      setFloorErrors(errs);
      return;
    }

    try {
      if (editingFloor) {
        await api.put(`/floors/${editingFloor.id}`, floorForm);
        notify('success', `Floor ${floorForm.level_name} updated successfully.`);
      } else {
        await api.post('/floors', floorForm);
        notify('success', `Floor ${floorForm.level_name} created successfully.`);
      }
      setShowFloorModal(false);
      fetchData();
    } catch (err) {
      const { message, fieldErrors } = extractApiErrors(err, 'Error saving floor.');
      setFloorErrors((prev) => ({ ...prev, ...fieldErrors }));
      notify('error', message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      if (deleteDialog.type === 'unit') {
        await api.delete(`/units/${deleteDialog.target.id}`);
        notify('success', `Unit ${deleteDialog.target.unit_no} deleted.`);
      } else {
        await api.delete(`/floors/${deleteDialog.target.id}`);
        notify('success', `Floor ${deleteDialog.target.level_name} deleted.`);
      }
      setDeleteDialog(null);
      fetchData();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Error deleting record.');
      setDeleteDialog(null);
    } finally {
      setDeleting(false);
    }
  };

  // Filtered units
  const filteredUnits = units.filter((u) => {
    const matchFloor = !filterFloor || String(u.floor_id) === String(filterFloor);
    const matchStatus = !filterStatus || u.status === filterStatus;
    const matchType = !filterType || u.unit_type === filterType;
    const matchSearch =
      !searchUnit || u.unit_no?.toLowerCase().includes(searchUnit.toLowerCase());
    return matchFloor && matchStatus && matchType && matchSearch;
  });

  const previewCam = (Number(unitForm.size_sqft) || 0) * (Number(unitForm.cam_rate_per_sqft) || 0);
  const previewTotal = (Number(unitForm.base_rent_bdt) || 0) + previewCam;

  return (
    <div className="space-y-6">
      <ToastBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Header and Sub-Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Space &amp; Floor Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure architectural floors, blocks, retail shops, and corporate office suites.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex p-1 bg-slate-200 rounded-xl text-xs font-bold text-slate-600">
            <button
              onClick={() => setActiveTab('units')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'units'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'hover:text-slate-900'
              }`}
            >
              Units &amp; Suites ({units.length})
            </button>
            <button
              onClick={() => setActiveTab('floors')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'floors'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'hover:text-slate-900'
              }`}
            >
              Floors &amp; Zones ({floors.length})
            </button>
          </div>

          {activeTab === 'units' ? (
            <button
              onClick={() => handleOpenUnitModal()}
              disabled={floors.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4" /> Add Unit
            </button>
          ) : (
            isSuperAdmin && (
              <button
                onClick={() => handleOpenFloorModal()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95"
              >
                <Plus className="w-4 h-4" /> Add Floor
              </button>
            )
          )}
        </div>
      </div>

      {/* TAB 1: UNITS & SUITES */}
      {activeTab === 'units' && (
        <div className="space-y-4">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search Unit No..."
                  value={searchUnit}
                  onChange={(e) => setSearchUnit(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <select
                value={filterFloor}
                onChange={(e) => setFilterFloor(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">All Floors</option>
                {floors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.level_name} ({f.zone_type})
                  </option>
                ))}
              </select>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">All Types</option>
                <option value="Retail Shop">Retail Shop</option>
                <option value="Office Suite">Office Suite</option>
                <option value="Kiosk">Kiosk</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">All Statuses</option>
                <option value="Vacant">Vacant</option>
                <option value="Occupied">Occupied</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-medium">
              Showing <strong>{filteredUnits.length}</strong> of {units.length} units
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-xs text-slate-500 font-bold uppercase tracking-wider">
              Loading Units &amp; Floor Directory...
            </div>
          ) : filteredUnits.length === 0 ? (
            <EmptyState
              icon={Building}
              title="No Commercial Units Registered"
              description={
                floors.length === 0
                  ? 'Add a floor first under Floors & Zones before registering commercial units.'
                  : 'Register new retail shops or corporate office suites under your created floors.'
              }
              actionText={floors.length > 0 ? 'Add New Unit' : isSuperAdmin ? 'Add First Floor' : undefined}
              onAction={
                floors.length > 0
                  ? () => handleOpenUnitModal()
                  : isSuperAdmin
                  ? () => {
                      setActiveTab('floors');
                      handleOpenFloorModal();
                    }
                  : undefined
              }
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Unit No</th>
                      <th className="py-3 px-4">Floor / Zone</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Size (Sq. Ft.)</th>
                      <th className="py-3 px-4 text-right">Base Rent (৳)</th>
                      <th className="py-3 px-4 text-right">CAM Rate (৳)</th>
                      <th className="py-3 px-4 text-right">Est. Monthly (৳)</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUnits.map((u) => {
                      const camAmt = (Number(u.size_sqft) || 0) * (Number(u.cam_rate_per_sqft) || 0);
                      const estMonthly = (Number(u.base_rent_bdt) || 0) + camAmt;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {u.unit_no}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">
                              {u.floor?.level_name || 'Unassigned'}
                            </div>
                            <div className="text-[10px] text-slate-500">{u.floor?.zone_type}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                              {u.unit_type}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-slate-700">
                            {formatNumber(u.size_sqft)} sqft
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-slate-900">
                            {formatBDT(u.base_rent_bdt)}
                          </td>
                          <td className="py-3 px-4 text-right text-slate-600">
                            ৳ {Number(u.cam_rate_per_sqft || 15).toFixed(2)}/sqft
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-amber-700">
                            {formatBDT(estMonthly)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                u.status === 'Occupied'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : u.status === 'Maintenance'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-slate-100 text-slate-700 border border-slate-300'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenUnitModal(u)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Edit Unit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {isSuperAdmin && (
                                <button
                                  onClick={() => setDeleteDialog({ type: 'unit', target: u })}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Delete Unit"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FLOORS & ZONES */}
      {activeTab === 'floors' && (
        <div className="space-y-4">
          {floors.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No Complex Floors Registered"
              description="Define the levels of Total Office Center (e.g. Ground Floor, Level 1, Food Court, Basement Parking)."
              actionText={isSuperAdmin ? 'Add Level / Floor' : undefined}
              onAction={isSuperAdmin ? () => handleOpenFloorModal() : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {floors.map((fl) => (
                <div
                  key={fl.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 tracking-tight">
                        {fl.level_name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {fl.zone_type}
                        </span>
                        {fl.block_code && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            {fl.block_code}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenFloorModal(fl)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          title="Edit Floor"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteDialog({ type: 'floor', target: fl })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete Floor"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 mb-4 min-h-[32px]">
                    {fl.description || 'No architectural notes specified for this level.'}
                  </p>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-semibold">
                    <span>Total Units: <strong>{fl.units_count || 0}</strong></span>
                    <span className="text-emerald-600">{fl.occupied_units_count || 0} Occupied</span>
                    <span className="text-amber-600">{fl.vacant_units_count || 0} Vacant</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD / EDIT UNIT */}
      {showUnitModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100">
                {editingUnit ? `Edit Unit ${editingUnit.unit_no}` : 'Register Commercial Unit'}
              </h3>
              <button
                onClick={() => setShowUnitModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUnit} noValidate className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Unit Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Suite-302 / Shop-G05"
                    value={unitForm.unit_no}
                    onChange={(e) => {
                      setUnitForm({ ...unitForm, unit_no: e.target.value });
                      setUnitErrors((p) => ({ ...p, unit_no: undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      unitErrors.unit_no ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {unitErrors.unit_no && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{unitErrors.unit_no}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Floor Level *</label>
                  <select
                    required
                    value={unitForm.floor_id}
                    onChange={(e) => setUnitForm({ ...unitForm, floor_id: e.target.value })}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      unitErrors.floor_id ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  >
                    <option value="">Select Level</option>
                    {floors.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.level_name} ({f.zone_type})
                      </option>
                    ))}
                  </select>
                  {unitErrors.floor_id && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{unitErrors.floor_id}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Unit Type *</label>
                  <select
                    value={unitForm.unit_type}
                    onChange={(e) => setUnitForm({ ...unitForm, unit_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="Retail Shop">Retail Shop</option>
                    <option value="Office Suite">Office Suite</option>
                    <option value="Kiosk">Kiosk</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Size (Sq. Ft.) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="e.g. 1200"
                    value={unitForm.size_sqft}
                    onChange={(e) => {
                      setUnitForm({ ...unitForm, size_sqft: e.target.value });
                      const err = validatePositive(e.target.value, 'Unit size (Sq. Ft.)', 1);
                      setUnitErrors((p) => ({ ...p, size_sqft: err || undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      unitErrors.size_sqft ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {unitErrors.size_sqft && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{unitErrors.size_sqft}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Base Monthly Rent (BDT ৳) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g. 85000"
                    value={unitForm.base_rent_bdt}
                    onChange={(e) => {
                      setUnitForm({ ...unitForm, base_rent_bdt: e.target.value });
                      const err = validateNonNegative(e.target.value, 'Base monthly rent', true);
                      setUnitErrors((p) => ({ ...p, base_rent_bdt: err || undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold ${
                      unitErrors.base_rent_bdt ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {unitErrors.base_rent_bdt && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{unitErrors.base_rent_bdt}</p>
                  )}
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">CAM Rate (৳ / sqft)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Standard 15.00"
                    value={unitForm.cam_rate_per_sqft}
                    onChange={(e) => {
                      setUnitForm({ ...unitForm, cam_rate_per_sqft: e.target.value });
                      const err = validateNonNegative(e.target.value, 'CAM rate', false);
                      setUnitErrors((p) => ({ ...p, cam_rate_per_sqft: err || undefined }));
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                      unitErrors.cam_rate_per_sqft ? 'border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {unitErrors.cam_rate_per_sqft && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{unitErrors.cam_rate_per_sqft}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Occupancy Status</label>
                <select
                  value={unitForm.status}
                  onChange={(e) => setUnitForm({ ...unitForm, status: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  <option value="Vacant">Vacant</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1 text-[11px] text-amber-900">
                <div className="flex justify-between">
                  <span>Calculated Monthly CAM Charge:</span>
                  <strong>{formatBDT(previewCam)}</strong>
                </div>
                <div className="flex justify-between pt-1 border-t border-amber-200 font-bold">
                  <span>Estimated Total BDT / Month:</span>
                  <span className="text-slate-950 font-black">{formatBDT(previewTotal)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowUnitModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold uppercase tracking-wider"
                >
                  {editingUnit ? 'Save Changes' : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT FLOOR */}
      {showFloorModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
              <h3 className="text-sm font-bold tracking-wider uppercase text-slate-100">
                {editingFloor ? `Edit ${editingFloor.level_name}` : 'Add Complex Floor / Level'}
              </h3>
              <button
                onClick={() => setShowFloorModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFloor} noValidate className="p-6 space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Level / Floor Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ground Floor, Level 1, Basement 1"
                  value={floorForm.level_name}
                  onChange={(e) => {
                    setFloorForm({ ...floorForm, level_name: e.target.value });
                    setFloorErrors((p) => ({ ...p, level_name: undefined }));
                  }}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none ${
                    floorErrors.level_name ? 'border-rose-500' : 'border-slate-200'
                  }`}
                />
                {floorErrors.level_name && (
                  <p className="text-[10px] text-rose-600 font-semibold mt-1">{floorErrors.level_name}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Zoning Type *</label>
                  <select
                    value={floorForm.zone_type}
                    onChange={(e) => setFloorForm({ ...floorForm, zone_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="Shopping Mall">Shopping Mall</option>
                    <option value="Food Court">Food Court</option>
                    <option value="Corporate Office">Corporate Office</option>
                    <option value="Basement Parking">Basement Parking</option>
                    <option value="Rooftop Lounge">Rooftop Lounge</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Block Code</label>
                  <input
                    type="text"
                    placeholder="e.g. Block-A"
                    value={floorForm.block_code}
                    onChange={(e) => setFloorForm({ ...floorForm, block_code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Architectural Notes / Description</label>
                <textarea
                  rows={3}
                  placeholder="Facility features, escalators, emergency exits, etc."
                  value={floorForm.description}
                  onChange={(e) => setFloorForm({ ...floorForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowFloorModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold uppercase tracking-wider"
                >
                  {editingFloor ? 'Save Floor' : 'Create Floor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteDialog)}
        title={deleteDialog?.type === 'unit' ? 'Delete Commercial Unit' : 'Delete Complex Floor'}
        message={
          deleteDialog?.type === 'unit'
            ? `Are you sure you want to delete Unit ${deleteDialog.target.unit_no}? Units with active leases cannot be deleted.`
            : deleteDialog
            ? `Are you sure you want to delete ${deleteDialog.target.level_name}? Floors with registered units or active leases cannot be deleted.`
            : ''
        }
        confirmText="Delete Permanently"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialog(null)}
      />
    </div>
  );
}
