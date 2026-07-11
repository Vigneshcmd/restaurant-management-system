import React, { useState, useEffect } from 'react';
import { 
  Smartphone, QrCode as QrIcon, ShoppingCart, Send, Compass, ArrowLeft, 
  Trash, MessageSquare, AlertCircle, ShoppingBag, Plus, Minus, CheckCircle
} from 'lucide-react';
import QRCode from 'qrcode';
import api from '../services/api';
import { MenuItem, MenuCategory } from '../types';

interface QRScannerSimProps {
  menuItems: MenuItem[];
  categories: MenuCategory[];
  onOrderPlaced: () => void;
}

export default function QRScannerSim({ menuItems, categories, onOrderPlaced }: QRScannerSimProps) {
  const tableMatch = window.location.pathname.match(/^\/table\/([^/]+)/);
  const tableFromPath = tableMatch ? tableMatch[1] : null;
  const isDirectCustomerMode = window.location.pathname === '/dine-in' || 
                               window.location.pathname === '/customer-menu' || 
                               tableFromPath !== null || 
                               new URLSearchParams(window.location.search).has('table');

  // Simulator States
  const [tableNumber, setTableNumber] = useState(() => {
    if (tableFromPath) return tableFromPath;
    const params = new URLSearchParams(window.location.search);
    return params.get('table') || '03';
  });
  const [guestName, setGuestName] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('guest') || (isDirectCustomerMode ? 'Table Guest' : '');
  });
  const [scanned, setScanned] = useState(() => {
    return isDirectCustomerMode;
  });
  const [qrDataUrl, setQrDataUrl] = useState('');
  
  // Mobile Order States
  const [selectedCat, setSelectedCat] = useState('all');
  const [cart, setCart] = useState<Array<{ itemId: string; quantity: number; notes: string }>>([]);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderComplete, setOrderComplete] = useState<any>(null);

  // Customer Feedback Form state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackFood, setFeedbackFood] = useState(5);
  const [feedbackService, setFeedbackService] = useState(5);
  const [feedbackComments, setFeedbackComments] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const handleSendFeedback = async (orderId: string) => {
    setSubmittingFeedback(true);
    try {
      await api.post('/feedback', {
        rating: feedbackRating,
        foodQuality: feedbackFood,
        serviceQuality: feedbackService,
        comments: feedbackComments,
        orderId: orderId
      });
      setFeedbackSent(true);
    } catch (err) {
      console.error("Error sending dine-in feedback:", err);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Cart notes state
  const [tempNote, setTempNote] = useState<Record<string, string>>({});

  // Dynamically compile and generate a real QR Code using the qrcode library
  useEffect(() => {
    const customerOrderUrl = `${window.location.origin}/table/${tableNumber}?guest=${encodeURIComponent(guestName || 'Guest')}`;
    QRCode.toDataURL(customerOrderUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#10B981', // Emerald green QR markers
        light: '#0F1219' // Match our dark theme slate background
      }
    })
    .then(url => {
      setQrDataUrl(url);
    })
    .catch(err => {
      console.error("Failed to generate dynamic table QR code:", err);
    });
  }, [tableNumber, guestName]);

  const filteredItems = menuItems.filter(item => {
    if (!item.isAvailable) return false; // customers only see what is in stock
    if (selectedCat === 'all') return true;
    return item.categoryId === selectedCat;
  });

  const handleScanSimulation = () => {
    if (!guestName.trim()) {
      alert("Please enter your name to customize your guest session.");
      return;
    }
    setScanned(true);
    setOrderComplete(null);
    setCart([]);
  };

  const addToCart = (itemId: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.itemId === itemId);
      if (existing) {
        return prev.map(i => i.itemId === itemId ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { itemId, quantity: 1, notes: '' }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => {
      return prev.map(i => {
        if (i.itemId === itemId) {
          const next = i.quantity + delta;
          return next > 0 ? { ...i, quantity: next } : null;
        }
        return i;
      }).filter((x): x is { itemId: string; quantity: number; notes: string } => x !== null);
    });
  };

  const updateNotes = (itemId: string, noteText: string) => {
    setCart(prev => prev.map(i => i.itemId === itemId ? { ...i, notes: noteText } : i));
  };

  const getCartTotal = () => {
    return cart.reduce((acc, curr) => {
      const item = menuItems.find(m => m.id === curr.itemId);
      const pr = item ? item.price : 0;
      return acc + (pr * curr.quantity);
    }, 0);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    try {
      const response = await api.post('/orders/checkout', {
        tableNumber,
        customerName: guestName,
        items: cart
      });

      if (response.data.success) {
        setOrderComplete(response.data.order);
        setCart([]);
        onOrderPlaced(); // update kitchen logs
      }
    } catch (err: any) {
      alert("Error checking out: " + err.message);
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (isDirectCustomerMode) {
    return (
      <div className="w-full min-h-screen bg-[#090b0f] flex flex-col justify-between overflow-hidden relative text-white font-sans p-4" id="direct-qr-ordering-view">
        {/* Order completion success state */}
        {orderComplete ? (
          <div className="flex flex-col items-center justify-start text-center h-full space-y-3.5 py-6 animate-fade-in bg-slate-950/98 absolute inset-0 p-5 overflow-y-auto z-10">
            <div className="w-12 h-12 rounded-full bg-[#0f2e21] border border-emerald-950 text-emerald-400 flex items-center justify-center animate-bounce shrink-0">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h5 className="font-extrabold text-white text-base">Order Received!</h5>
              <p className="text-[10px] text-slate-500 mt-0.5">Seat Ref: Table {orderComplete.tableNumber} | Ticket ID: #{orderComplete.id.split('-').pop()}</p>
            </div>

            {/* Interactive Feedback Form */}
            {!feedbackSent ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 w-full text-left space-y-3 shrink-0">
                <p className="font-black text-xs text-emerald-400 border-b border-slate-800 pb-1.5">Rate Chef Marcus' Recipes!</p>
                
                {/* Overall Rating */}
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold block">Overall Experience</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button 
                        key={star} 
                        type="button"
                        onClick={() => setFeedbackRating(star)}
                        className={`text-sm focus:outline-none transition-transform active:scale-90 ${star <= feedbackRating ? 'text-[#FFD700]' : 'text-slate-600'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {/* Food Quality */}
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold block">Culinary &amp; Food Taste</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button 
                        key={star} 
                        type="button"
                        onClick={() => setFeedbackFood(star)}
                        className={`text-sm focus:outline-none transition-transform active:scale-90 ${star <= feedbackFood ? 'text-[#FFD700]' : 'text-slate-600'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {/* Service Quality */}
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold block">Counter &amp; Dining Service</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button 
                        key={star} 
                        type="button"
                        onClick={() => setFeedbackService(star)}
                        className={`text-sm focus:outline-none transition-transform active:scale-90 ${star <= feedbackService ? 'text-[#FFD700]' : 'text-slate-600'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                {/* Optional comments */}
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold block">Additional Comments</span>
                  <textarea
                    placeholder="Tell us what you liked or how we can improve..."
                    rows={2}
                    value={feedbackComments}
                    onChange={(e) => setFeedbackComments(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-[10px] text-white focus:outline-none focus:border-emerald-500 placeholder-slate-600"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleSendFeedback(orderComplete.id)}
                  disabled={submittingFeedback}
                  className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] rounded-xl transition-all cursor-pointer"
                >
                  {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            ) : (
              <div className="bg-[#0f2e21] border border-emerald-950 text-emerald-400 rounded-2xl p-4 w-full text-center space-y-1.5 shrink-0">
                <p className="font-extrabold text-xs text-white">Feedback Submitted!</p>
                <p className="text-[9px] text-emerald-450 leading-relaxed">
                  Thank you! Your ratings have been logged to our operational feedback dashboards to help our chefs maintain high standards.
                </p>
              </div>
            )}

            <button
              onClick={() => {
                setOrderComplete(null);
                setCart([]);
                setFeedbackSent(false);
                setFeedbackComments('');
                setFeedbackRating(5);
                setFeedbackFood(5);
                setFeedbackService(5);
              }}
              className="w-full py-2 bg-slate-900 border border-slate-800 text-slate-300 font-extrabold text-xs rounded-xl hover:bg-slate-850 transition-colors cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        ) : null}

        {/* Digital menu header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mt-2">
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-xs text-black">R</div>
            <div>
              <h5 className="font-black text-white text-sm">GRILL &amp; BAKE</h5>
              <p className="text-[10px] text-slate-400 font-mono">Table: {tableNumber} | Guest: {guestName}</p>
            </div>
          </div>
          <div className="text-[10px] bg-slate-900 border border-slate-800 text-emerald-400 font-black font-mono px-2 py-1 rounded">
            DINE-IN ACTIVE
          </div>
        </div>

        {/* Dynamic scroll categories */}
        <div className="flex gap-1 overflow-x-auto py-2 shrink-0 no-scrollbar">
          <button
            onClick={() => setSelectedCat('all')}
            className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all border shrink-0 cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            All Items
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedCat(c.id)}
              className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all border shrink-0 cursor-pointer ${
                selectedCat === c.id
                  ? 'bg-slate-800 border-slate-700 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Items listing */}
        <div className="flex-grow overflow-y-auto space-y-3 pr-0.5 my-3">
          {filteredItems.map(item => {
            const quantityInCart = cart.find(ci => ci.itemId === item.id)?.quantity || 0;
            return (
              <div key={item.id} className="bg-[#0F1219] border border-slate-800 p-3 rounded-xl flex gap-3 shadow-sm justify-between items-center">
                <div className="flex gap-3 w-full">
                  <img 
                    referrerPolicy="no-referrer"
                    src={item.image} 
                    alt={item.name} 
                    className="w-16 h-16 rounded-lg object-cover border border-slate-800 shrink-0" 
                  />
                  <div className="space-y-1 min-w-0 flex flex-col justify-center">
                    <h6 className="font-bold text-white text-xs truncate leading-none">{item.name}</h6>
                    <p className="text-[10px] text-slate-400 line-clamp-1">{item.description}</p>
                    <div className="text-xs font-bold text-emerald-400 font-mono">₹{item.price.toLocaleString('en-IN')}</div>
                  </div>
                </div>

                {quantityInCart > 0 ? (
                  <div className="flex items-center gap-1.5 shrink-0 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                    <button onClick={() => updateQuantity(item.id, -1)} className="w-6 h-6 rounded bg-slate-800 border border-slate-700 text-xs text-white font-bold shrink-0 cursor-pointer">-</button>
                    <span className="text-xs font-black min-w-[14px] text-center text-emerald-400 font-mono">{quantityInCart}</span>
                    <button onClick={() => addToCart(item.id)} className="w-6 h-6 rounded bg-emerald-500 border border-emerald-400 text-black text-xs font-bold shrink-0 cursor-pointer">+</button>
                  </div>
                ) : (
                  <button
                    onClick={() => addToCart(item.id)}
                    className="px-3 py-1.5 bg-emerald-500 text-black font-extrabold text-[10px] rounded-lg shadow hover:bg-emerald-400 shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Expandable Cart area & Checkout */}
        {cart.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md space-y-4 shrink-0 animate-slide-up">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider">YOUR CART ({cart.length})</span>
              <span className="font-bold text-emerald-400 font-mono text-sm">₹{getCartTotal().toLocaleString('en-IN')}</span>
            </div>

            {/* Minimal rows */}
            <div className="max-h-36 overflow-y-auto space-y-2.5 pr-0.5">
              {cart.map(ci => {
                const item = menuItems.find(m => m.id === ci.itemId);
                if (!item) return null;
                return (
                  <div key={ci.itemId} className="space-y-1.5 bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                    <div className="flex justify-between items-center text-[11px] font-semibold text-slate-300">
                      <span>x{ci.quantity} {item.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-400 font-bold font-bold font-mono">₹{(item.price * ci.quantity).toLocaleString('en-IN')}</span>
                        <button onClick={() => updateQuantity(ci.itemId, -ci.quantity)} className="text-rose-400 hover:text-rose-300 cursor-pointer text-sm">×</button>
                      </div>
                    </div>
                    
                    {/* Note input per row item */}
                    <input
                      type="text"
                      placeholder="Add spice notes (e.g. Extra spicy, no onions)..."
                      className="w-full px-2.5 py-1 border border-slate-800 rounded text-[9px] bg-slate-900 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                      value={tempNote[ci.itemId] || ci.notes || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTempNote(prev => ({ ...prev, [ci.itemId]: val }));
                        updateNotes(ci.itemId, val);
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleCheckout}
              disabled={submittingOrder}
              className="w-full py-2.5 bg-emerald-500 text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer hover:bg-emerald-400"
            >
              {submittingOrder ? 'Sending to Kitchen Chef...' : 'Place Dining Order'}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start animate-fade-in" id="qr-module-view">
      
      {/* Simulator Controller View */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">QR Ordering Simulation Platform</h3>
          <p className="text-xs text-slate-400">Experience how guests seamlessly dine and execute real-time checkout on seat</p>
        </div>

        <div className="bg-[#0F1219] border border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <QrIcon className="w-4 h-4 text-emerald-400 animate-pulse" /> Print Dynamic Table QR Session
          </h4>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Select Table Seat</label>
              <select
                className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-slate-300 focus:border-emerald-500 focus:outline-none"
                value={tableNumber}
                onChange={(e) => {
                  setTableNumber(e.target.value);
                  setScanned(false);
                }}
              >
                {['01', '02', '03', '04', '05', '11', '12', '14'].map(tab => (
                  <option key={tab} value={tab} className="bg-slate-900 text-slate-300">Table seat {tab}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Guest Name</label>
              <input
                type="text"
                placeholder="e.g. Liam Smith"
                className="w-full px-3.5 py-2 border border-slate-850 rounded-xl text-xs bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
            </div>
          </div>

          <div className="border border-slate-850 bg-slate-950/40 p-6 rounded-2xl flex flex-col items-center text-center space-y-4">
            {/* Render real compiled QR Code */}
            <div className="p-4 bg-[#0F1219] rounded-2xl shadow-sm border border-slate-800 flex items-center justify-center min-h-[180px]">
              {qrDataUrl ? (
                <img 
                  src={qrDataUrl} 
                  alt={`Table ${tableNumber} QR Code`} 
                  className="w-40 h-40 rounded-xl border border-slate-800/60 object-contain"
                />
              ) : (
                <div className="w-40 h-40 flex items-center justify-center text-slate-500 font-mono text-[10px]">
                  Generating QR...
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 max-w-[280px] leading-relaxed font-sans">
              Scan simulated: This generates a real encoded URL linked directly to this specific seat ID and guest identity.
            </p>

            <button
              onClick={handleScanSimulation}
              className="px-6 py-2 bg-emerald-500 text-black font-black text-xs rounded-xl shadow hover:bg-emerald-400 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              id="btn-scan-qr-sim"
            >
              Scan Table {tableNumber} Code <Smartphone className="w-4 h-4 text-black" />
            </button>
          </div>
        </div>
      </div>

      {/* Simulator Device Frame for customer experience */}
      <div className="flex justify-center">
        <div className="w-full max-w-[375px] h-[720px] bg-slate-950 rounded-[48px] p-3.5 shadow-2xl border-[10px] border-slate-850 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 inset-x-0 h-6 flex justify-center z-20">
            <div className="w-28 h-4 bg-slate-850 rounded-b-xl"></div>
          </div>

          {/* Scanned device state screen */}
          {scanned ? (
            <div className="w-full h-full bg-slate-900 rounded-[34px] p-4 pt-8 flex flex-col justify-between overflow-hidden relative text-white">
              
              {/* Order completion success state */}
              {orderComplete ? (
                <div className="flex flex-col items-center justify-start text-center h-full space-y-3.5 py-6 animate-fade-in bg-slate-950/98 absolute inset-0 rounded-[34px] p-5 overflow-y-auto z-10">
                  <div className="w-10 h-10 rounded-full bg-[#0f2e21] border border-emerald-950 text-emerald-400 flex items-center justify-center animate-bounce shrink-0">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-white text-base">Order Received!</h5>
                    <p className="text-[9px] text-slate-500 mt-0.5">Seat Ref: Table {orderComplete.tableNumber} | Ticket ID: #{orderComplete.id.split('-').pop()}</p>
                  </div>

                  {/* Interactive Feedback Form */}
                  {!feedbackSent ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 w-full text-left space-y-2.5 shrink-0">
                      <p className="font-black text-[11px] text-emerald-400 border-b border-slate-800 pb-1">Rate Chef Marcus' Recipes!</p>
                      
                      {/* Overall Rating */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-slate-400 font-bold block">Overall Experience</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button 
                              key={star} 
                              type="button"
                              onClick={() => setFeedbackRating(star)}
                              className={`text-xs focus:outline-none transition-transform active:scale-90 ${star <= feedbackRating ? 'text-[#FFD700]' : 'text-slate-600'}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Food Quality */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-slate-400 font-bold block">Culinary &amp; Food Taste</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button 
                              key={star} 
                              type="button"
                              onClick={() => setFeedbackFood(star)}
                              className={`text-xs focus:outline-none transition-transform active:scale-90 ${star <= feedbackFood ? 'text-[#FFD700]' : 'text-slate-600'}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Service Quality */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-slate-400 font-bold block">Counter &amp; Dining Service</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button 
                              key={star} 
                              type="button"
                              onClick={() => setFeedbackService(star)}
                              className={`text-xs focus:outline-none transition-transform active:scale-90 ${star <= feedbackService ? 'text-[#FFD700]' : 'text-slate-600'}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Optional comments */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] text-slate-400 font-bold block">Additional Comments</span>
                        <textarea
                          placeholder="Tell us what you liked or how we can improve..."
                          rows={2}
                          value={feedbackComments}
                          onChange={(e) => setFeedbackComments(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-[9px] text-white focus:outline-none focus:border-emerald-500 placeholder-slate-600"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSendFeedback(orderComplete.id)}
                        disabled={submittingFeedback}
                        className="w-full py-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[9px] rounded-lg transition-all cursor-pointer"
                      >
                        {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                      </button>
                    </div>
                  ) : (
                    <div className="bg-[#0f2e21] border border-emerald-950 text-emerald-400 rounded-2xl p-3 w-full text-center space-y-1 shrink-0">
                      <p className="font-extrabold text-[11px] text-white">Feedback Submitted!</p>
                      <p className="text-[8px] text-emerald-450 leading-relaxed">
                        Thank you! Your ratings have been logged to our operational feedback dashboards to help our chefs maintain high standards.
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setOrderComplete(null);
                      setCart([]);
                      setFeedbackSent(false);
                      setFeedbackComments('');
                      setFeedbackRating(5);
                      setFeedbackFood(5);
                      setFeedbackService(5);
                    }}
                    className="w-full py-1.5 bg-slate-900 border border-slate-800 text-slate-300 font-extrabold text-[10px] rounded-lg hover:bg-slate-850 transition-colors cursor-pointer"
                  >
                    Back to Menu
                  </button>
                </div>
              ) : null}

              {/* Digital menu header */}
              <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-[10px] text-black">R</div>
                  <div>
                    <h5 className="font-black text-white text-xs">GRILL &amp; BAKE</h5>
                    <p className="text-[8px] text-slate-500 font-mono">Table seat: {tableNumber} (Active)</p>
                  </div>
                </div>
                <button 
                  onClick={() => setScanned(false)}
                  className="text-[9px] font-bold text-rose-400 underline hover:text-rose-300 cursor-pointer"
                >
                  Exit Table
                </button>
              </div>

              {/* Dynamic scroll categories */}
              <div className="flex gap-1 overflow-x-auto py-2 shrink-0 no-scrollbar">
                <button
                  onClick={() => setSelectedCat('all')}
                  className={`px-2.5 py-1 text-[9px] font-bold uppercase rounded-lg transition-all border shrink-0 cursor-pointer ${
                    selectedCat === 'all'
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-950 border-slate-850 text-slate-400'
                  }`}
                >
                  All
                </button>
                {categories.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCat(c.id)}
                    className={`px-2.5 py-1 text-[9px] font-bold uppercase rounded-lg transition-all border shrink-0 cursor-pointer ${
                      selectedCat === c.id
                        ? 'bg-slate-800 border-slate-700 text-white'
                        : 'bg-slate-950 border-slate-850 text-slate-400'
                    }`}
                  >
                    {c.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Items listing */}
              <div className="flex-grow overflow-y-auto space-y-2.5 pr-0.5 my-2">
                {filteredItems.map(item => {
                  const quantityInCart = cart.find(ci => ci.itemId === item.id)?.quantity || 0;
                  return (
                    <div key={item.id} className="bg-slate-950 border border-slate-850 p-2.5 rounded-xl flex gap-3 shadow-sm justify-between items-center">
                      <div className="flex gap-2 w-full">
                        <img 
                          referrerPolicy="no-referrer"
                          src={item.image} 
                          alt={item.name} 
                          className="w-12 h-12 rounded-lg object-cover border border-slate-850 shrink-0" 
                        />
                        <div className="space-y-0.5 min-w-0">
                          <h6 className="font-bold text-white text-[11px] truncate leading-none">{item.name}</h6>
                          <p className="text-[9px] text-slate-500 line-clamp-1">{item.description}</p>
                          <div className="text-[10px] font-bold text-emerald-400 font-mono">₹{item.price.toLocaleString('en-IN')}</div>
                        </div>
                      </div>

                      {quantityInCart > 0 ? (
                        <div className="flex items-center gap-1.5 shrink-0 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                          <button onClick={() => updateQuantity(item.id, -1)} className="w-5 h-5 rounded bg-slate-855 border border-slate-700 text-xs text-white font-bold shrink-0 cursor-pointer">-</button>
                          <span className="text-[10px] font-black min-w-[12px] text-center text-emerald-400 font-mono">{quantityInCart}</span>
                          <button onClick={() => addToCart(item.id)} className="w-5 h-5 rounded bg-emerald-500 border border-emerald-400 text-black text-xs font-bold shrink-0 cursor-pointer">+</button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item.id)}
                          className="px-2.5 py-1 bg-emerald-500 text-black font-extrabold text-[9px] rounded-lg shadow hover:bg-emerald-405 shrink-0 cursor-pointer"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Expandable Cart area & Checkout */}
              {cart.length > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 shadow-md space-y-3 shrink-0 animate-slide-up">
                  <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                    <span className="text-[10px] font-bold text-slate-500 tracking-wider">YOUR CART ({cart.length})</span>
                    <span className="font-bold text-emerald-405 font-mono text-xs">₹{getCartTotal().toLocaleString('en-IN')}</span>
                  </div>

                  {/* Minimal rows */}
                  <div className="max-h-24 overflow-y-auto space-y-2 pr-0.5">
                    {cart.map(ci => {
                      const item = menuItems.find(m => m.id === ci.itemId);
                      if (!item) return null;
                      return (
                        <div key={ci.itemId} className="space-y-1 bg-slate-900/50 p-1.5 rounded-lg border border-slate-855">
                          <div className="flex justify-between items-center text-[10px] font-semibold text-slate-300">
                            <span>x{ci.quantity} {item.name}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-slate-400">₹{(item.price * ci.quantity).toLocaleString('en-IN')}</span>
                              <button onClick={() => updateQuantity(ci.itemId, -ci.quantity)} className="text-rose-450 hover:text-rose-300 cursor-pointer text-xs">×</button>
                            </div>
                          </div>
                          
                          {/* Note input per row item */}
                          <input
                            type="text"
                            placeholder="Add spice notes..."
                            className="w-full px-2 py-0.5 border border-slate-800 rounded text-[8px] bg-slate-950/50 text-white placeholder-slate-650 focus:border-emerald-500 focus:outline-none"
                            value={tempNote[ci.itemId] || ci.notes || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setTempNote(prev => ({ ...prev, [ci.itemId]: val }));
                              updateNotes(ci.itemId, val);
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={handleCheckout}
                    disabled={submittingOrder}
                    className="w-full py-2 bg-emerald-500 text-black font-extrabold text-[10px] rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer hover:bg-emerald-400"
                  >
                    {submittingOrder ? 'Sending to Kitchen Chef...' : 'Place Dining Order'}
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div className="w-full h-full bg-slate-900 rounded-[34px] flex flex-col justify-between items-center p-6 py-20 text-center text-white">
              <div className="space-y-2 pt-10">
                <Smartphone className="w-12 h-12 text-emerald-400 mx-auto animate-pulse" />
                <h5 className="font-black tracking-tight text-sm">Guest Smartphone View</h5>
                <p className="text-slate-450 text-[10px] max-w-[200px] leading-relaxed mx-auto">
                  Type your name on the controller and click scan code to launch the active table session.
                </p>
              </div>

              <div className="border border-slate-800 p-4 bg-slate-950/80 rounded-2xl w-full text-left space-y-1">
                <span className="text-[8px] uppercase tracking-widest text-slate-500 font-extrabold block">Camera Simulator View</span>
                <p className="text-[9px] text-slate-455 leading-normal font-sans">
                  Looking for QR markers of Table seat: <strong className="text-emerald-405 font-mono">{tableNumber}</strong>
                </p>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
