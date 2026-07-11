import React, { useState } from 'react';
import { 
  Flame, Plus, Layers, Sparkles, Check, Edit3, Trash2, 
  ToggleLeft, ToggleRight, Loader2, Image as ImageIcon 
} from 'lucide-react';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import api from '../services/api';
import { MenuItem, MenuCategory } from '../types';

interface MenuPanelProps {
  menuItems: MenuItem[];
  categories: MenuCategory[];
  onMenuUpdated: () => void;
}

export default function MenuPanel({ menuItems, categories, onMenuUpdated }: MenuPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // States of Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  const filteredItems = selectedCategory === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.categoryId === selectedCategory);

  const startEdit = (item: MenuItem) => {
    setEditingItem(item);
    setIsCreating(false);
    setName(item.name);
    setDescription(item.description);
    setPrice(String(item.price));
    setCategoryId(item.categoryId);
    setImage(item.image);
    setIsAvailable(item.isAvailable);
  };

  const startCreate = () => {
    setIsCreating(true);
    setEditingItem(null);
    setName('');
    setDescription('');
    setPrice('');
    setCategoryId(categories[0]?.id || '');
    setImage('');
    setIsAvailable(true);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingItem(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price || !categoryId) return;
    setSubmitting(true);

    const savedUserStr = localStorage.getItem('saas_restaurant_user');
    const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-1' };

    try {
      const payload = {
        name,
        description,
        price: parseFloat(price),
        categoryId,
        image: image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60",
        isAvailable,
        userId: savedUser.id
      };

      if (editingItem) {
        // Edit flow
        const response = await api.put(`/menu/${editingItem.id}`, payload);
        if (response.data.success) {
          onMenuUpdated();
          cancelForm();
        }
      } else {
        // Create flow
        const response = await api.post('/menu', payload);
        if (response.data.success) {
          onMenuUpdated();
          cancelForm();
        }
      }
    } catch (err) {
      alert("Error saving item: " + err);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailabilityState = async (item: MenuItem) => {
    const savedUserStr = localStorage.getItem('saas_restaurant_user');
    const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-1' };

    try {
      const response = await api.put(`/menu/${item.id}`, {
        isAvailable: !item.isAvailable,
        userId: savedUser.id
      });
      if (response.data.success) {
        onMenuUpdated();
      }
    } catch (err) {
      alert("Error toggling presence: " + err);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const confirmText = "Are you sure you would like to delete this menu dish mapping?";
    if (!window.confirm(confirmText)) return;

    const savedUserStr = localStorage.getItem('saas_restaurant_user');
    const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-1' };

    try {
      const response = await api.delete(`/menu/${itemId}?userId=${savedUser.id}`);
      if (response.data.success) {
        onMenuUpdated();
        cancelForm();
      }
    } catch (err) {
      alert("Error deleting item: " + err);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="menu-module-view">
      <div>
        <h3 className="text-lg font-bold text-white tracking-tight">Menu</h3>
        <p className="text-xs text-slate-400">Manage menu recipes.</p>
      </div>
      
      {/* Dynamic toggle categories */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all cursor-pointer border ${
              selectedCategory === 'all'
                ? 'bg-slate-800/80 text-white border-slate-700'
                : 'bg-slate-950 text-slate-400 border-slate-850 hover:bg-slate-800/20'
            }`}
          >
            All Catered ({menuItems.length})
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all cursor-pointer border ${
                selectedCategory === cat.id
                  ? 'bg-slate-800/80 text-white border-slate-700'
                  : 'bg-slate-950 text-slate-400 border-slate-850 hover:bg-slate-800/20'
              }`}
            >
              {cat.name} ({menuItems.filter(i => i.categoryId === cat.id).length})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex bg-slate-950 border border-slate-850 rounded-xl p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Visual Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Table (MUI Grid)
            </button>
          </div>

          <button
            onClick={startCreate}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 text-black rounded-xl text-xs font-bold transition-all hover:bg-emerald-400 active:scale-95 cursor-pointer flex-shrink-0"
          >
            <Plus className="w-4 h-4" /> Add Menu Item
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Item List or DataGrid */}
        {viewMode === 'grid' ? (
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredItems.map(item => (
              <div 
                key={item.id} 
                className={`bg-[#0F1219] border rounded-2xl p-4 shadow-sm hover:border-slate-700 transition-all flex flex-col justify-between ${
                  !item.isAvailable ? 'border-dashed border-rose-900/40 bg-rose-950/5' : 'border-slate-800'
                }`}
              >
                <div className="flex gap-4">
                  <img 
                    referrerPolicy="no-referrer"
                    src={item.image} 
                    alt={item.name} 
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-800"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-white leading-tight text-sm">{item.name}</span>
                      {!item.isAvailable && (
                        <span className="px-2 py-0.5 bg-rose-955 text-rose-400 font-bold border border-rose-900/40 text-[8px] uppercase tracking-wide rounded">OUT OF STOCK</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{item.description}</p>
                    <div className="text-sm font-bold text-emerald-450 font-mono">₹{item.price.toFixed(2)}</div>
                  </div>
                </div>

                {/* Action buttons on card */}
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-850">
                  <button
                    onClick={() => toggleAvailabilityState(item)}
                    className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-slate-300 font-bold cursor-pointer"
                  >
                    {item.isAvailable ? (
                      <>
                        <ToggleRight className="w-5 h-5 text-emerald-500" /> Live
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5 text-slate-650" /> Suspended
                      </>
                    )}
                  </button>

                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded text-slate-400 hover:text-white transition-all cursor-pointer"
                      title="Edit Item"
                      id={`btn-edit-item-${item.id}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 bg-rose-950/20 border border-rose-900/50 rounded text-rose-400 hover:text-rose-300 transition-all cursor-pointer"
                      title="Delete Item"
                      id={`btn-delete-item-${item.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="lg:col-span-2 bg-[#0F1219] border border-slate-800 rounded-2xl p-4 shadow-sm" style={{ height: 500 }}>
            <DataGrid
              rows={filteredItems}
              columns={[
                { 
                  field: 'name', 
                  headerName: 'Item Name', 
                  width: 160, 
                  renderCell: (params: GridRenderCellParams) => <span className="font-bold text-white">{params.value as string}</span> 
                },
                { 
                  field: 'price', 
                  headerName: 'Price', 
                  width: 100, 
                  renderCell: (params: GridRenderCellParams) => <span className="font-mono text-emerald-450 font-bold">₹{(params.value as number).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span> 
                },
                { 
                  field: 'isAvailable', 
                  headerName: 'Availability', 
                  width: 140, 
                  renderCell: (params: GridRenderCellParams) => params.value ? (
                    <span className="px-2 py-0.5 bg-emerald-950/45 border border-emerald-900 text-emerald-400 font-bold text-[9px] uppercase tracking-wide rounded">LIVE</span>
                  ) : (
                    <span className="px-2 py-0.5 bg-rose-950/45 border border-rose-900 text-rose-400 font-bold text-[9px] uppercase tracking-wide rounded">SUSPENDED</span>
                  )
                },
                { 
                  field: 'description', 
                  headerName: 'Description', 
                  flex: 1, 
                  minWidth: 150 
                },
                {
                  field: 'actions',
                  headerName: 'Actions',
                  width: 130,
                  sortable: false,
                  renderCell: (params: GridRenderCellParams) => (
                    <div className="flex gap-2 py-1">
                      <button
                        onClick={() => startEdit(params.row)}
                        className="px-2 py-1 bg-slate-900 border border-slate-800 hover:border-slate-600 rounded text-slate-350 font-bold text-[10px] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteItem(params.row.id)}
                        className="px-2 py-1 bg-rose-950/20 border border-rose-900/50 rounded text-rose-400 hover:text-rose-350 font-bold text-[10px] cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  )
                }
              ]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 8 },
                },
              }}
              pageSizeOptions={[5, 8, 15]}
              disableRowSelectionOnClick
              sx={{
                border: 'none',
                color: '#94A3B8',
                '& .MuiDataGrid-cell': {
                  borderBottom: '1px solid #1E293B',
                },
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: 'rgba(15, 18, 25, 0.4)',
                  borderBottom: '1px solid #334155',
                  color: '#fff',
                },
                '& .MuiDataGrid-footerContainer': {
                  borderTop: '1px solid #334155',
                },
              }}
            />
          </div>
        )}

        {/* Form panel editor */}
        <div className="space-y-4 font-sans">
          {(isCreating || editingItem) ? (
            <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
              <h4 className="font-extrabold text-white text-sm tracking-tight border-b border-slate-800 pb-3">
                {editingItem ? 'Edit Dish Catalog' : 'Add New Dish Catalog'}
              </h4>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Item Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Classic Margherita"
                    className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Category Group</label>
                  <select
                    className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-slate-300 focus:border-emerald-500 focus:outline-none"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Price (₹)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0"
                      className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Status</label>
                    <select
                      className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-slate-300 focus:border-emerald-500 focus:outline-none"
                      value={isAvailable ? 'true' : 'false'}
                      onChange={(e) => setIsAvailable(e.target.value === 'true')}
                    >
                      <option value="true">In Stock (Active)</option>
                      <option value="false">Out of Stock</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Image URL</label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash..."
                    className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">Dish Description</label>
                  <textarea
                    rows={3}
                    placeholder="Describe ingredient origins or flavors..."
                    className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cancelForm}
                    className="flex-1 py-2 border border-slate-800 rounded-xl text-xs font-bold text-slate-400 hover:bg-slate-800/30 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-emerald-500 text-black rounded-xl text-xs font-bold hover:bg-emerald-400 flex items-center justify-center gap-1.5 cursor-pointer"
                    id="submit-menu-edit"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />}
                    Confirm Changes
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-[#0F1219] border border-dashed border-slate-800 rounded-2xl p-6 text-center py-10 space-y-2">
              <ImageIcon className="w-8 h-8 text-slate-650 mx-auto animate-pulse" />
              <h4 className="font-bold text-white text-xs">Curator Dashboard Panel</h4>
              <p className="text-[11px] text-slate-500 max-w-[200px] mx-auto leading-normal">
                Click "Edit" on any chef menu item, or click "Add Menu Item" above to create brand new recipes.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
