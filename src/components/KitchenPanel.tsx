import React, { useState, useEffect } from 'react';
import { 
  Play, Check, Loader2, Utensils, Timer, RefreshCw, AlertCircle, 
  ToggleLeft, ToggleRight, Radio, BellRing, ChevronRight, Sparkles
} from 'lucide-react';
import api from '../services/api';
import { Order, OrderStatus } from '../types';

interface KitchenPanelProps {
  orders: Order[];
  onOrderUpdated: () => void;
}

export default function KitchenPanel({ orders, onOrderUpdated }: KitchenPanelProps) {
  const [activeTab, setActiveTab] = useState<'Active' | 'History'>('Active');
  const [simulatorEnabled, setSimulatorEnabled] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Active status groups for Chef workflow
  const activeStatuses = ['Placed', 'Preparing', 'Ready'];

  const filteredOrders = orders.filter(o => {
    if (activeTab === 'Active') {
      return activeStatuses.includes(o.status);
    } else {
      return !activeStatuses.includes(o.status);
    }
  });

  // Check state of simulator from backend on mount
  useEffect(() => {
    const fetchSimulatorStatus = async () => {
      try {
        const response = await api.get('/simulator/status');
        setSimulatorEnabled(response.data.enabled);
      } catch (err) {
        console.warn("Simulator endpoint unresolvable.", err);
      }
    };
    fetchSimulatorStatus();
  }, []);

  // Poll orders and simulator status every 5 seconds to provide ultra-high fidelity real-time simulation feel
  useEffect(() => {
    const interval = setInterval(() => {
      onOrderUpdated();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleStatusTransition = async (orderId: string, currentStatus: OrderStatus) => {
    setSubmittingId(orderId);
    let nextStatus: OrderStatus = 'Placed';

    if (currentStatus === 'Placed') nextStatus = 'Preparing';
    else if (currentStatus === 'Preparing') nextStatus = 'Ready';
    else if (currentStatus === 'Ready') nextStatus = 'Served';

    try {
      const savedUserStr = localStorage.getItem('saas_restaurant_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : { id: 'u-2' };

      const response = await api.put(`/orders/${orderId}/status`, {
        status: nextStatus,
        userId: savedUser.id
      });

      if (response.data.success) {
        onOrderUpdated();
      }
    } catch (err) {
      console.error("Failed to update status", err);
    } finally {
      setSubmittingId(null);
    }
  };

  const toggleSimulator = async () => {
    try {
      const response = await api.post('/simulator/toggle');
      if (response.data.success) {
        setSimulatorEnabled(response.data.enabled);
        onOrderUpdated();
      }
    } catch (err) {
      alert("Failed toggling simulation stream: " + err);
    }
  };

  const getStatusBadgeStyles = (status: OrderStatus) => {
    switch (status) {
      case 'Placed':
        return 'bg-amber-950/40 text-amber-400 border-amber-900/40 animate-pulse';
      case 'Preparing':
        return 'bg-blue-950/40 text-blue-400 border-blue-900/40';
      case 'Ready':
        return 'bg-[#0f2e21] text-emerald-400 border-emerald-950/60';
      case 'Served':
        return 'bg-slate-800/60 text-slate-400 border-slate-700/60';
      case 'Paid':
        return 'bg-purple-950/40 text-purple-400 border-purple-900/40';
      default:
        return 'bg-rose-950/40 text-rose-405 border-rose-900/40';
    }
  };

  const getStageActionText = (status: OrderStatus) => {
    switch (status) {
      case 'Placed':
        return 'Start Preparation';
      case 'Preparing':
        return 'Mark Ready';
      case 'Ready':
        return 'Serve Food';
      default:
        return 'Completed';
    }
  };

  // 1. Calculate Estimated Prep Time based on items
  const getEstimatedPrepTime = (orderItems: any[]) => {
    let maxTime = 5;
    orderItems.forEach(item => {
      const nameLower = item.name.toLowerCase();
      if (nameLower.includes('burger') || nameLower.includes('lasagna') || nameLower.includes('ribs') || nameLower.includes('steak') || nameLower.includes('salmon')) {
        maxTime = Math.max(maxTime, 15);
      } else if (nameLower.includes('chocolate') || nameLower.includes('cake') || nameLower.includes('pudding') || nameLower.includes('tart')) {
        maxTime = Math.max(maxTime, 8);
      } else if (nameLower.includes('sourdough') || nameLower.includes('soup') || nameLower.includes('salad') || nameLower.includes('toast')) {
        maxTime = Math.max(maxTime, 6);
      }
    });
    return maxTime;
  };

  // 2. Determine Dynamic Priority Badge
  const getPriorityInfo = (minutesAgo: number, hasNotes: boolean) => {
    if (minutesAgo >= 12) {
      return { label: 'RUSH PRIORITY', color: 'bg-rose-950/60 text-rose-400 border-rose-900/60 font-black animate-bounce' };
    }
    if (minutesAgo >= 7 || hasNotes) {
      return { label: 'HIGH PRIORITY', color: 'bg-amber-950/40 text-amber-400 border-amber-900/45 font-bold' };
    }
    if (minutesAgo >= 3) {
      return { label: 'MEDIUM', color: 'bg-blue-950/40 text-blue-450 border-blue-900/40' };
    }
    return { label: 'STANDARD', color: 'bg-slate-900/60 text-slate-400 border-slate-800' };
  };

  return (
    <div className="space-y-6 animate-fade-in" id="kitchen-module-view">
      <div>
        <h3 className="text-lg font-bold text-white tracking-tight">Kitchen</h3>
        <p className="text-xs text-slate-400">Track and prepare customer orders.</p>
      </div>

      {/* Simulation Banner */}
      <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${simulatorEnabled ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/30 animate-pulse' : 'bg-slate-900 text-slate-500 border border-slate-800'}`}>
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">Order Simulator</h3>
            <p className="text-slate-400 text-xs">Simulate customer orders.</p>
          </div>
        </div>

        <button
          onClick={toggleSimulator}
          className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 border cursor-pointer ${
            simulatorEnabled 
              ? 'bg-emerald-950/50 text-emerald-400 border-emerald-900/50 shadow-sm' 
              : 'bg-slate-900 text-slate-400 border-slate-800'
          }`}
          id="toggle-simulator-button"
        >
          {simulatorEnabled ? (
            <>
              Simulator ON (Streaming orders every 10s)
              <ToggleRight className="w-6 h-6 text-emerald-400" />
            </>
          ) : (
            <>
              Simulator OFF (Idle mode)
              <ToggleLeft className="w-6 h-6 text-slate-600" />
            </>
          )}
        </button>
      </div>

      {/* Tab switching */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('Active')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all cursor-pointer ${
              activeTab === 'Active'
                ? 'bg-slate-800/80 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
            }`}
          >
            Live Kitchen Order Boards ({orders.filter(o => activeStatuses.includes(o.status)).length})
          </button>
          <button
            onClick={() => setActiveTab('History')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs tracking-wide transition-all cursor-pointer ${
              activeTab === 'History'
                ? 'bg-slate-800/80 text-white border border-slate-700'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
            }`}
          >
            Past Served Orders ({orders.filter(o => !activeStatuses.includes(o.status)).length})
          </button>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-slate-500 font-semibold bg-slate-950/60 border border-slate-805 px-3 py-1 rounded-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
          Live Socket Broadcast Active
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-[#0F1219] border border-dashed border-slate-800 text-center py-16 rounded-2xl">
          <Utensils className="w-10 h-10 text-slate-600 mx-auto mb-2" />
          <p className="text-slate-400 font-semibold text-sm">No order tickets currently tracked here.</p>
          <p className="text-slate-500 text-xs mt-1">
            {activeTab === 'Active' ? 'Enable the order simulator above to stream mock customer orders.' : 'Orders will appear here once served.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredOrders.map((order) => {
            const minutesAgo = Math.floor((Date.now() - new Date(order.timestamp).getTime()) / 60000);
            const prepEstimate = getEstimatedPrepTime(order.items);
            const hasSpecialInstructions = order.items.some(i => i.notes && i.notes.trim().length > 0);
            const priority = getPriorityInfo(minutesAgo, hasSpecialInstructions);
            
            return (
              <div 
                key={order.id} 
                className="bg-[#0F1219] border border-slate-800 rounded-2xl shadow-sm hover:border-slate-700 transition-all duration-300 flex flex-col justify-between overflow-hidden"
                id={`kitchen-card-${order.id}`}
              >
                {/* Header card info */}
                <div className="p-5 border-b border-slate-850 space-y-3 bg-slate-900/20">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">TABLE</span>
                      <h4 className="text-2.5xl font-bold text-white leading-none mt-0.5">{order.tableNumber}</h4>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className={`px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-md border ${getStatusBadgeStyles(order.status)}`}>
                        {order.status}
                      </span>
                      {/* Priority Badge */}
                      <span className={`px-2 py-0.5 text-[8px] font-extrabold tracking-wider rounded border ${priority.color}`}>
                        {priority.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-540">
                    <span className="text-slate-500">Order ID: <strong className="text-slate-300">#{order.id.split('-').pop()}</strong></span>
                    <span className="flex items-center gap-1 text-slate-400">
                      <Timer className="w-3.5 h-3.5" /> 
                      {minutesAgo <= 0 ? 'Just now' : `${minutesAgo}m ago`}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-1 border-t border-slate-800/40">
                    {order.customerName ? (
                      <div className="text-[9px] text-emerald-400 bg-emerald-950/45 border border-emerald-900/30 px-2 py-0.5 rounded font-mono uppercase inline-block">
                        Guest: {order.customerName}
                      </div>
                    ) : (
                      <div className="text-[9px] text-slate-500 font-mono">DINE IN</div>
                    )}

                    {/* Estimated Prep Time Badge */}
                    <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded border border-slate-850">
                      <Sparkles className="w-2.5 h-2.5" /> Est: {prepEstimate}m
                    </span>
                  </div>
                </div>

                {/* Items collection */}
                <div className="p-5 flex-grow space-y-3.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-2 border-b border-dashed border-slate-850 pb-2">
                      <div className="space-y-0.5 w-full">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300 leading-none">{item.name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold">
                            x{item.quantity}
                          </span>
                        </div>
                        {item.notes && (
                          <p className="text-[10px] text-rose-450 font-bold pl-2 border-l border-rose-900/60 mt-1 italic">
                            * Instruction: {item.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Action button bar */}
                {activeStatuses.includes(order.status) && (
                  <div className="p-4 bg-slate-900/40 border-t border-slate-850">
                    <button
                      onClick={() => handleStatusTransition(order.id, order.status)}
                      disabled={submittingId === order.id}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        order.status === 'Placed'
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : order.status === 'Preparing'
                          ? 'bg-blue-600 hover:bg-blue-500 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                      }`}
                      id={`btn-kitchen-action-${order.id}`}
                    >
                      {submittingId === order.id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Transmitting status...
                        </>
                      ) : (
                        <>
                          {getStageActionText(order.status)} <ChevronRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
