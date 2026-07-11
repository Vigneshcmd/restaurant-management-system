import React, { useState } from 'react';
import { 
  Receipt, DollarSign, CreditCard, Landmark, CheckCircle, 
  HelpCircle, Sparkles, Printer, ArrowRight, ShieldCheck, QrCode
} from 'lucide-react';
import { DataGrid } from '@mui/x-data-grid';
import api from '../services/api';
import { Order, Payment } from '../types';

interface BillingPanelProps {
  orders: Order[];
  payments: Payment[];
  onPaymentProcessed: () => void;
}

export default function BillingPanel({ orders, payments, onPaymentProcessed }: BillingPanelProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card'>('Card');
  const [processing, setProcessing] = useState(false);
  const [printModalOrder, setPrintModalOrder] = useState<Order | null>(null);

  const activeBillingOrders = orders.filter(o => o.status !== 'Paid' && o.status !== 'Cancelled');
  const activeOrder = orders.find(o => o.id === selectedOrderId);

  const handleProcessPayment = async () => {
    if (!selectedOrderId || !activeOrder) return;
    setProcessing(true);
    try {
      const savedUserStr = localStorage.getItem('saas_restaurant_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-3' };

      const response = await api.post('/payments', {
        orderId: selectedOrderId,
        method: paymentMethod,
        userId: savedUser.id
      });

      if (response.data.success) {
        onPaymentProcessed();
        setPrintModalOrder(activeOrder); // Trigger printed invoice view automatically!
        setSelectedOrderId(null);
      }
    } catch (err) {
      alert('Error creating transaction audit sequence');
    } finally {
      setProcessing(false);
    }
  };

  const getPaymentIcon = (method: string) => {
    switch (method) {
      case 'UPI':
        return <QrCode className="w-4 h-4 text-emerald-600" />;
      case 'Card':
        return <CreditCard className="w-4 h-4 text-indigo-600" />;
      default:
        return <DollarSign className="w-4 h-4 text-amber-600" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in" id="billing-module-view">
      
      {/* Active tickets for billing & recent payments */}
      <div className="space-y-6 lg:col-span-2">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">Billing</h3>
          <p className="text-xs text-slate-400">Manage customer payments.</p>
        </div>

        {/* Unpaid orders */}
        <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pending Table Checkout Bills</h4>
          
          {activeBillingOrders.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 italic text-center font-mono">No active table bills pending checkout at the moment.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeBillingOrders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => setSelectedOrderId(ord.id)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedOrderId === ord.id
                      ? 'border-emerald-500 bg-slate-900/40 ring-1 ring-emerald-500/20'
                      : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
                  }`}
                  id={`btn-select-bill-${ord.id}`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">TABLE {ord.tableNumber}</span>
                    <span className="text-[10px] bg-slate-800 text-slate-350 font-bold px-2 py-0.5 rounded-full uppercase">
                      {ord.status}
                    </span>
                  </div>
                  <div className="font-extrabold text-white text-sm">₹{ord.total.toLocaleString('en-IN')}</div>
                  <div className="text-[10px] text-slate-500 mt-1 flex justify-between font-mono">
                    <span>{ord.items.reduce((a,b) => a+b.quantity, 0)} items</span>
                    <span>#{ord.id.split('-').pop()}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Transaction History Log containing DataGrid */}
        <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Invoiced Transactions Ledger (MUI Data Grid)</h4>
          
          <div style={{ height: 260, width: '100%' }} className="text-slate-300">
            <DataGrid
              rows={payments}
              columns={[
                { field: 'id', headerName: 'Receipt ID', width: 110 },
                { field: 'orderId', headerName: 'Order ID', width: 110 },
                { field: 'tableNumber', headerName: 'Table', width: 90 },
                { field: 'method', headerName: 'Method', width: 100 },
                { 
                  field: 'total', 
                  headerName: 'Total Bill', 
                  width: 110,
                  renderCell: (params: any) => (
                    <span className="font-bold text-emerald-400">₹{params.value?.toLocaleString('en-IN')}</span>
                  )
                },
                { 
                  field: 'timestamp', 
                  headerName: 'Processed At', 
                  width: 150,
                  valueFormatter: (value?: string) => value ? new Date(value).toLocaleTimeString() : ''
                },
                {
                  field: 'actions',
                  headerName: 'Actions',
                  width: 120,
                  sortable: false,
                  renderCell: (params: any) => (
                    <button
                      onClick={() => {
                        const originalOrder = orders.find(o => o.id === params.row.orderId);
                        if (originalOrder) setPrintModalOrder(originalOrder);
                      }}
                      className="px-2 py-1 text-[10px] bg-slate-900 border border-slate-800 text-emerald-450 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      Print Invoice
                    </button>
                  )
                }
              ]}
              initialState={{
                pagination: {
                  paginationModel: { pageSize: 3 },
                },
              }}
              pageSizeOptions={[3, 5, 10]}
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
        </div>

      </div>

      {/* Checkout Sidebar processing & Receipt template */}
      <div className="space-y-6">
        <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
          <h4 className="font-black text-white text-sm tracking-tight border-b border-slate-850 pb-3 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-400" /> Active Settlement Invoice
          </h4>

          {activeOrder ? (
            <div className="space-y-5">
              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Ref:</span>
                  <span className="font-bold text-slate-300 font-mono">#{activeOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Table Placement:</span>
                  <span className="font-bold text-slate-300">Table {activeOrder.tableNumber}</span>
                </div>
                {activeOrder.customerName && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Guest Name:</span>
                    <span className="font-bold text-slate-300 capitalize">{activeOrder.customerName}</span>
                  </div>
                )}
              </div>

              {/* Items listing */}
              <div className="border-t border-b border-dashed border-slate-800 py-3 max-h-40 overflow-y-auto space-y-2">
                {activeOrder.items.map(item => (
                  <div key={item.id} className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400 font-normal">x{item.quantity} {item.name}</span>
                    <span className="text-slate-300 font-mono">₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              {/* GST Breakdown */}
              <div className="text-xs space-y-2 font-medium">
                <div className="flex justify-between">
                  <span className="text-slate-505">Subtotal:</span>
                  <span className="text-slate-300 font-mono">₹{activeOrder.subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-505">GST (5% SGST + CGST):</span>
                  <span className="text-slate-300 font-mono">₹{activeOrder.taxGst.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-white text-sm pt-2 border-t border-slate-800">
                  <span>Grand Total:</span>
                  <span className="text-emerald-400 font-mono text-base">₹{activeOrder.total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Payment Selectors */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Method of Payment</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Card', 'UPI', 'Cash'] as const).map(method => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-3 border rounded-xl font-bold text-[11px] flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                        paymentMethod === method
                          ? 'border-emerald-500 bg-emerald-950/30 text-emerald-400 ring-1 ring-emerald-500/10'
                          : 'border-slate-805 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {getPaymentIcon(method)}
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleProcessPayment}
                disabled={processing}
                className="w-full py-2.5 bg-emerald-500 text-black font-bold text-xs rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors cursor-pointer"
                id="btn-confirm-checkout"
              >
                {processing ? 'Securing Funds...' : 'Process Payment & Seal Bill'} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="text-slate-500 font-medium text-xs font-mono py-8 text-center bg-slate-950/40 rounded-2xl border border-dashed border-slate-800">
              Select or check-out any pending table order bill on the left workspace.
            </div>
          )}
        </div>
      </div>

      {/* Invoice Printer Mock Modal Pop-up */}
      {printModalOrder && (
        <div className="fixed inset-0 bg-[#06080c]/85 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#0F1219] border border-slate-800 rounded-3xl shadow-2xl p-6 max-w-sm w-full space-y-6 relative">
            <div className="text-center space-y-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0f2e21] border border-emerald-950 text-emerald-400">
                <ShieldCheck className="w-3 h-3" /> Transaction Sealed
              </span>
              <h4 className="font-mono text-sm font-extrabold text-white uppercase tracking-widest mt-2">AI GRILL &amp; BAKE SAAS</h4>
              <p className="text-[10px] text-slate-400 font-mono">14 Premium Tech Boulevard, Sector V</p>
              <p className="text-[10px] text-slate-400 font-mono">GSTIN: 19AAHCA2212K1ZX</p>
            </div>

            <div className="border-t border-b border-dashed border-slate-800 py-3 font-mono text-[10px] text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>Date: {new Date(printModalOrder.timestamp).toLocaleDateString()}</span>
                <span>Time: {new Date(printModalOrder.timestamp).toLocaleTimeString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Table: {printModalOrder.tableNumber}</span>
                <span>Term Ref: #{printModalOrder.id.split('-').pop()}</span>
              </div>
              <div className="flex justify-between">
                <span>Client: {printModalOrder.customerName || 'None'}</span>
                <span>Cashier ID: CAS-JESS</span>
              </div>
            </div>

            {/* Receipt body rows */}
            <div className="font-mono text-[11px] text-slate-300 space-y-2 max-h-40 overflow-y-auto">
              <div className="flex justify-between border-b border-slate-850 pb-1 text-slate-500 font-bold">
                <span>Description</span>
                <span>Amt</span>
              </div>
              {printModalOrder.items.map(item => (
                <div key={item.id} className="flex justify-between">
                  <span>{item.quantity}x {item.name}</span>
                  <span>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            {/* Calculations block */}
            <div className="border-t border-dashed border-slate-800 pt-3 font-mono text-[10px] text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>Gross Subtotal:</span>
                <span>₹{printModalOrder.subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST (2.5%):</span>
                <span>₹{(printModalOrder.taxGst / 2).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST (2.5%):</span>
                <span>₹{(printModalOrder.taxGst / 2).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between font-bold text-white text-xs pt-2">
                <span>Invoice Total:</span>
                <span className="text-emerald-400 text-sm font-bold">₹{printModalOrder.total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="text-center font-mono text-[9px] text-slate-500 space-y-2">
              <p>*** System Sealed via Digital Bank Ledger ***</p>
              <div className="w-full h-8 bg-[repeating-linear-gradient(90deg,_#fff_0px,_#fff_1px,_transparent_1px,_transparent_4px)] mt-2 opacity-60"></div>
              <p className="font-bold uppercase text-slate-400">Thank you for dining with us!</p>
            </div>

            <button
              onClick={() => setPrintModalOrder(null)}
              className="w-full py-2 bg-slate-900 border border-slate-800 font-bold text-xs text-slate-305 rounded-xl hover:text-white transition-colors cursor-pointer"
            >
              Close Receipt Visualizer
            </button>
          </div>
        </div>
      )}
      
    </div>
  );
}
