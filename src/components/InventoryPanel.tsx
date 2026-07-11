import React, { useState, useEffect } from 'react';
import { 
  Package, Plus, AlertTriangle, ArrowUpRight, Sparkles, 
  Search, SlidersHorizontal, Layers, Percent, ShieldCheck, Timer
} from 'lucide-react';
import { 
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, 
  TableRow, TextField, MenuItem, Select, InputLabel, FormControl, Grid, Box
} from '@mui/material';
import api from '../services/api';
import { Ingredient } from '../types';

interface InventoryPanelProps {
  ingredients: Ingredient[];
  onRefreshStock: () => void;
}

export default function InventoryPanel({ ingredients, onRefreshStock }: InventoryPanelProps) {
  const [addingNew, setAddingNew] = useState(false);
  const [restockIngredient, setRestockIngredient] = useState<Ingredient | null>(null);
  
  // States of new item form
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('KG');
  const [currentStock, setCurrentStock] = useState('');
  const [minimumThreshold, setMinimumThreshold] = useState('');
  
  // State for restock modal value
  const [restockQty, setRestockQty] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // AI Forecast state
  const [forecast, setForecast] = useState<any>(null);
  const [loadingForecast, setLoadingForecast] = useState(true);

  // Search and filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Fetch forecast data on load to power AI-aware calculations
  useEffect(() => {
    setLoadingForecast(true);
    api.get('/ai/forecast')
      .then(res => {
        if (res.data.success) {
          setForecast(res.data);
        }
      })
      .catch(err => console.error("Failed to load inventory demand model forecasting:", err))
      .finally(() => setLoadingForecast(false));
  }, [ingredients]);

  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !unit) return;
    setSubmitting(true);
    try {
      const savedUserStr = localStorage.getItem('saas_restaurant_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-1' };

      const response = await api.post('/inventory', {
        name,
        unit,
        currentStock: parseFloat(currentStock) || 0,
        minimumThreshold: parseFloat(minimumThreshold) || 5,
        userId: savedUser.id
      });

      if (response.data.success) {
        onRefreshStock();
        setName('');
        setUnit('KG');
        setCurrentStock('');
        setMinimumThreshold('');
        setAddingNew(false);
      }
    } catch (err) {
      alert('Error registering ingredient item catalog.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestockSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockIngredient || !restockQty) return;
    setSubmitting(true);
    try {
      const savedUserStr = localStorage.getItem('saas_restaurant_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-1' };

      const newStock = restockIngredient.currentStock + parseFloat(restockQty);
      const response = await api.put(`/inventory/${restockIngredient.id}`, {
        currentStock: newStock,
        userId: savedUser.id
      });

      if (response.data.success) {
        onRefreshStock();
        setRestockIngredient(null);
        setRestockQty('');
      }
    } catch (err) {
      alert('Could not execute stock update.');
    } finally {
      setSubmitting(false);
    }
  };

  const lowStockItems = Array.isArray(ingredients) ? ingredients.filter(i => i.currentStock < i.minimumThreshold) : [];
  
  // Calculate Inventory Health Score (out of 100)
  const totalItems = Array.isArray(ingredients) ? ingredients.length : 0;
  const lowItemsCount = lowStockItems.length;
  const healthScore = totalItems > 0 ? Math.round(100 - (lowItemsCount / totalItems * 100)) : 100;

  const getHealthColorClass = (score: number) => {
    if (score >= 90) return 'text-emerald-400';
    if (score >= 75) return 'text-amber-400';
    return 'text-rose-450';
  };

  const getHealthBorderClass = (score: number) => {
    if (score >= 90) return 'border-emerald-900/30';
    if (score >= 75) return 'border-amber-900/30';
    return 'border-rose-900/30';
  };

  // Local filtering logic
  const filteredIngredients = (Array.isArray(ingredients) ? ingredients : []).filter(ing => {
    const matchesSearch = ing.name.toLowerCase().includes(search.toLowerCase());
    
    const isLow = ing.currentStock < ing.minimumThreshold;
    if (statusFilter === 'Low') return matchesSearch && isLow;
    if (statusFilter === 'Secure') return matchesSearch && !isLow;
    
    return matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in" id="inventory-module-view">
      
      {/* Overview Stat Badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#0F1219] border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-900 border border-slate-800 text-slate-400 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Warehouse Stock Catalog</div>
              <div className="text-2xl font-extrabold text-white mt-1">{totalItems} Items</div>
            </div>
          </div>
        </div>

        {/* INVENTORY HEALTH SCORE */}
        <div className={`bg-[#0F1219] border ${getHealthBorderClass(healthScore)} p-5 rounded-2xl flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-900 border border-slate-800 text-slate-400 rounded-xl">
              <ShieldCheck className={`w-5 h-5 ${getHealthColorClass(healthScore)}`} />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Inventory Health Score</div>
              <div className="text-2xl font-extrabold text-white mt-1 flex items-center gap-1.5">
                <span className={getHealthColorClass(healthScore)}>{healthScore}</span>
                <span className="text-slate-500 text-base font-normal">/ 100</span>
              </div>
            </div>
          </div>
          <span className={`text-[9px] uppercase tracking-wide font-bold px-2.5 py-1 rounded-full border ${
            healthScore >= 90 ? 'bg-[#0f2e21] border-emerald-950 text-emerald-450' :
            healthScore >= 75 ? 'bg-amber-950/40 border-amber-900/40 text-amber-400' :
            'bg-rose-950/40 border-rose-900/40 text-rose-400'
          }`}>
            {healthScore >= 90 ? 'Optimal' : healthScore >= 75 ? 'Warning' : 'Critical Action'}
          </span>
        </div>

        <div className="bg-rose-950/15 border border-rose-900/30 p-5 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-950/50 border border-rose-900/50 text-rose-400 rounded-xl">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Procurement Alerts</div>
              <div className="text-2xl font-extrabold text-rose-500 mt-1">{lowItemsCount} Warnings</div>
            </div>
          </div>
          {lowItemsCount > 0 && (
            <span className="px-2.5 py-1 bg-rose-950/65 text-rose-400 border border-rose-900/50 rounded-full font-bold text-[9px] tracking-wide uppercase">REACTION REQUIRED</span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">Inventory</h3>
          <p className="text-xs text-slate-400">Manage stock levels.</p>
        </div>

        <button
          onClick={() => {
            setAddingNew(true);
            setRestockIngredient(null);
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 text-black hover:bg-emerald-400 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Register New Ingredient
        </button>
      </div>

      {/* Forms Drawer Simulation */}
      {addingNew && (
        <div className="bg-[#0F1219] border border-slate-800 p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-white text-sm">Register New Warehouse Raw Stock</h4>
            <button type="button" onClick={() => setAddingNew(false)} className="text-xs text-slate-500 hover:text-slate-300 font-bold uppercase tracking-wider cursor-pointer">Cancel</button>
          </div>

          <form onSubmit={handleAddNew} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ingredient Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Italian Parsley"
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:outline-none focus:border-emerald-500"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Unit</label>
              <select
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-slate-300 focus:outline-none focus:border-emerald-500"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="KG">KG</option>
                <option value="Litre">Litre</option>
                <option value="Pcs">Pcs</option>
                <option value="Grams">Grams</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Current Stock qty</label>
              <input
                type="number"
                step="any"
                placeholder="0"
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:outline-none focus:border-emerald-500"
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-grow">
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Threshold</label>
                <input
                  type="number"
                  step="any"
                  placeholder="10"
                  className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:outline-none focus:border-emerald-500"
                  value={minimumThreshold}
                  onChange={(e) => setMinimumThreshold(e.target.value)}
                />
              </div>
              <button 
                type="submit" 
                disabled={submitting}
                className="px-4 py-2 bg-emerald-500 text-black font-semibold rounded-lg text-xs hover:bg-emerald-450 shrink-0 self-end h-8 cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Restock action panel */}
      {restockIngredient && (
        <div className="bg-[#0F1219] border border-emerald-900/30 p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-emerald-400 text-sm">
              Restock Raw Stock: <span className="text-white font-mono font-bold">[{restockIngredient.name}]</span>
            </h4>
            <button type="button" onClick={() => setRestockIngredient(null)} className="text-xs text-slate-500 hover:text-slate-350 font-bold uppercase tracking-wider cursor-pointer">Cancel</button>
          </div>

          <form onSubmit={handleRestockSave} className="flex gap-3 max-w-sm">
            <div className="flex-grow">
              <input
                type="number"
                step="any"
                required
                placeholder={`Quantity in ${restockIngredient.unit}`}
                className="w-full px-3 py-2 border border-slate-800 rounded-lg text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500/50 focus:outline-none focus:ring-0"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
              />
              <p className="text-[10px] text-slate-500 font-mono mt-1">Current logged amount: {restockIngredient.currentStock} {restockIngredient.unit}</p>
            </div>
            <button 
              type="submit" 
              className="px-5 py-2 bg-emerald-500 text-black font-bold rounded-lg text-xs hover:bg-emerald-400 h-8 shrink-0 cursor-pointer"
              id="submit-restock"
            >
              Confirm Restock
            </button>
          </form>
        </div>
      )}

      {/* FILTER CONTROLS */}
      <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F1219', borderColor: 'slate.800', borderRadius: 3 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <div className="relative">
              <input
                type="text"
                placeholder="Search ingredients..."
                className="w-full pl-9 pr-4 py-2 border border-slate-800 rounded-xl text-xs bg-slate-950/40 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            </div>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="status-filter-label">Warehouse Filter</InputLabel>
              <Select
                labelId="status-filter-label"
                label="Warehouse Filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                sx={{ borderRadius: 3, '& .MuiOutlinedInput-notchedOutline': { borderColor: 'slate.800' } }}
              >
                <MenuItem value="All">All Ingredients</MenuItem>
                <MenuItem value="Low">Low Stock Warnings Only</MenuItem>
                <MenuItem value="Secure">Secure Inventory Levels</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* MAIN HIGH DENSITY TABLE */}
      <TableContainer component={Paper} sx={{ bgcolor: '#0F1219', border: '1px solid #1E293B', borderRadius: 4, overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'rgba(15, 18, 25, 0.4)' }}>
            <TableRow sx={{ borderBottom: '1px solid #334155' }}>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Ingredient Name</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Min Safety Limit</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Current Stock Level</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Predicted Consumption (Tomorrow)</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Est. Days Remaining</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Procurement recommendation</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredIngredients.map((row) => {
              const isLow = row.currentStock < row.minimumThreshold;
              const ratio = Math.min((row.currentStock / (row.minimumThreshold || 1)) * 100, 100);

              // 1. Calculate Predicted Consumption
              let consumption = 0;
              if (forecast && forecast.predictedIngredients) {
                consumption = forecast.predictedIngredients[row.id] || 0;
              }
              if (consumption <= 0) {
                consumption = parseFloat((row.minimumThreshold * 0.12).toFixed(2));
              }

              // 2. Calculate Days Remaining
              let daysRemaining = '0';
              if (consumption > 0) {
                const days = row.currentStock / consumption;
                daysRemaining = days > 14 ? '14+' : days.toFixed(1);
              } else {
                daysRemaining = '14+';
              }

              // 3. Recommended Purchase
              let recommendation = '0';
              if (isLow) {
                recommendation = `${Math.ceil((row.minimumThreshold * 1.5) - row.currentStock)} ${row.unit}`;
              } else if (row.currentStock < row.minimumThreshold * 1.3) {
                recommendation = `${Math.ceil(consumption * 2)} ${row.unit} (Restock Buffer)`;
              } else {
                recommendation = '0 (Secure)';
              }

              return (
                <TableRow key={row.id} sx={{ borderBottom: '1px solid #1E293B', '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' } }}>
                  {/* Name */}
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg border ${isLow ? 'bg-rose-950/40 text-rose-450 border-rose-900/40' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                        <Package className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-slate-200">{row.name}</span>
                    </div>
                  </TableCell>

                  {/* Safety Limit */}
                  <TableCell>
                    <span className="font-semibold text-slate-400 font-mono text-xs">
                      Min {row.minimumThreshold} {row.unit}
                    </span>
                  </TableCell>

                  {/* Current Stock */}
                  <TableCell>
                    <div className="space-y-1 w-full max-w-[140px]">
                      <div className="flex justify-between items-center font-bold text-[11px]">
                        <span className={isLow ? 'text-rose-400 font-black' : 'text-slate-200'}>
                          {row.currentStock} {row.unit}
                        </span>
                        <span className="text-[10px] text-slate-500 font-normal">
                          {Math.round(ratio)}% safety
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                        <div 
                           className={`h-full rounded-full transition-all duration-500 ${isLow ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                          style={{ width: `${ratio}%` }}
                        ></div>
                      </div>
                    </div>
                  </TableCell>

                  {/* Predicted Consumption (Tomorrow) */}
                  <TableCell>
                    <span className="font-bold text-slate-200 font-mono text-xs flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      {consumption} {row.unit}
                    </span>
                  </TableCell>

                  {/* Est. Days Remaining */}
                  <TableCell>
                    <span className={`inline-flex items-center gap-1 font-bold text-xs ${
                      parseFloat(daysRemaining) < 3 ? 'text-rose-450' : 'text-slate-200'
                    }`}>
                      <Timer className="w-3.5 h-3.5 text-slate-500" />
                      {daysRemaining} Days
                    </span>
                  </TableCell>

                  {/* Procurement Recommendation */}
                  <TableCell>
                    <span className={`font-mono text-xs font-bold ${
                      isLow ? 'text-rose-400' : recommendation.includes('Buffer') ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      {recommendation}
                    </span>
                  </TableCell>

                  {/* Actions */}
                  <TableCell>
                    <button
                      onClick={() => {
                        setRestockIngredient(row);
                        setAddingNew(false);
                      }}
                      className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-[10px] tracking-wide uppercase rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      Restock <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filteredIngredients.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-500 py-8 italic font-mono text-xs">
                  No warehouse ingredients matched search criteria.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

    </div>
  );
}
