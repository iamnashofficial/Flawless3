import React, { useState, useEffect } from 'react';
import { X, Calculator, Truck, CheckCircle, Package } from 'lucide-react';
import { Transaction, ProductType, TransactionStatus } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (tx: any) => void;
  onUpdate?: (id: string, tx: any) => void;
  customerId: string;
  initialData?: Transaction; // For editing/finalizing
  defaultToFinalize?: boolean; // New prop to open directly in Finalize mode
}

const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose, onSubmit, onUpdate, customerId, initialData, defaultToFinalize }) => {
  const [type, setType] = useState<'INVOICE' | 'PAYMENT'>('INVOICE');
  const [isOrder, setIsOrder] = useState(false); // New state for Order Mode
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [product, setProduct] = useState<ProductType>('DIESEL');
  const [quantity, setQuantity] = useState<number>(0); // Delivered Quantity
  const [quantityOrdered, setQuantityOrdered] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [details, setDetails] = useState('');
  const [reference, setReference] = useState('');

  // Reset or Populate on Open
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        // Editing Mode (Finalizing an Order)
        setType(initialData.type);
        setDate(initialData.date);
        if (initialData.type === 'INVOICE') {
          setProduct(initialData.product || 'DIESEL');
          setQuantityOrdered(initialData.quantityOrdered || 0);
          
          // Pre-fill delivered qty with ordered qty if finalizing or if set
          setQuantity(initialData.quantity || initialData.quantityOrdered || 0);
          
          setPrice(initialData.pricePerLitre || 0);
          setDeliveryNote(initialData.deliveryNote || '');
          setInvoiceNumber(initialData.invoiceNumber || '');
          
          // If defaultToFinalize is true, we force isOrder to false (Completed mode)
          // Otherwise, we respect the current status (PENDING -> isOrder=true)
          if (defaultToFinalize) {
             setIsOrder(false);
          } else {
             setIsOrder(initialData.status === 'PENDING');
          }
        } else {
          setTotal(initialData.totalValue);
          setDetails(initialData.details);
          setReference(initialData.reference || '');
        }
      } else {
        // New Mode
        resetForm();
      }
    }
  }, [isOpen, initialData, defaultToFinalize]);

  const resetForm = () => {
    setType('INVOICE');
    setIsOrder(false);
    setDate(new Date().toISOString().split('T')[0]);
    setProduct('DIESEL');
    setQuantity(0);
    setQuantityOrdered(0);
    setPrice(0);
    setTotal(0);
    setDeliveryNote('');
    setInvoiceNumber('');
    setDetails('');
    setReference('');
  };

  // Auto-calculate total
  useEffect(() => {
    if (type === 'INVOICE') {
      // If it's an order, calculate based on ordered qty, else delivered qty
      const qty = isOrder ? quantityOrdered : quantity;
      setTotal(qty * price);
    }
  }, [quantity, quantityOrdered, price, type, isOrder]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Status Logic
    const status: TransactionStatus = (type === 'INVOICE' && isOrder) ? 'PENDING' : 'COMPLETED';

    const txData: any = {
      customerId,
      date,
      type,
      status,
      details: type === 'INVOICE' 
        ? `${product} - ${status === 'PENDING' ? `Order ${quantityOrdered}L` : `${quantity}L Delivered`}` 
        : details || `Payment: ${reference}`,
      totalValue: total,
      reference: type === 'PAYMENT' ? reference : undefined,
    };

    if (type === 'INVOICE') {
      txData.product = product;
      txData.quantityOrdered = Number(quantityOrdered);
      txData.quantity = status === 'COMPLETED' ? Number(quantity) : 0;
      txData.pricePerLitre = Number(price);
      txData.deliveryNote = deliveryNote;
      txData.invoiceNumber = invoiceNumber;
    }

    if (initialData && onUpdate) {
        // If we are finalizing, we force status to COMPLETED if user unchecked 'Order'
        onUpdate(initialData.id, txData);
    } else {
        onSubmit(txData);
    }
    onClose();
  };

  const isFinalizing = initialData?.status === 'PENDING' && !isOrder;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up">
        <div className="bg-slate-50 p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800">
            {initialData 
              ? (isFinalizing ? 'Finalize Delivery' : 'Edit Transaction') 
              : 'Record New Transaction'
            }
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Toggle Type - Only show for new transactions */}
          {!initialData && (
            <div className="flex bg-slate-100 p-1 rounded-lg mb-6">
                <button
                type="button"
                onClick={() => setType('INVOICE')}
                className={`flex-1 py-2 rounded-md text-sm font-semibold transition-all ${type === 'INVOICE' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                Order / Invoice
                </button>
                <button
                type="button"
                onClick={() => { setType('PAYMENT'); setIsOrder(false); }}
                className={`flex-1 py-2 rounded-md text-sm font-semibold transition-all ${type === 'PAYMENT' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                Payment
                </button>
            </div>
          )}

          {/* Order Toggle */}
          {type === 'INVOICE' && (
              <div className="flex items-center gap-3 mb-4 p-3 bg-amber-50 rounded-lg border border-amber-100">
                  <div className={`w-5 h-5 rounded border flex items-center justify-center cursor-pointer ${isOrder ? 'bg-amber-500 border-amber-500' : 'bg-white border-slate-300'}`}
                       onClick={() => setIsOrder(!isOrder)}>
                      {isOrder && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                  </div>
                  <div onClick={() => setIsOrder(!isOrder)} className="cursor-pointer">
                      <div className="text-sm font-bold text-slate-800">Log as Order (Pre-delivery)</div>
                      <div className="text-xs text-slate-500">Track order before entering invoice numbers</div>
                  </div>
              </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Date</label>
              <input required type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            
            {type === 'INVOICE' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Product</label>
                <select value={product} onChange={e => setProduct(e.target.value as ProductType)} className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="DIESEL">Diesel</option>
                  <option value="PETROL">Petrol</option>
                </select>
              </div>
            )}
          </div>

          {type === 'INVOICE' ? (
            <>
              {!isOrder && (
                  <div className="grid grid-cols-2 gap-4 animate-fade-in">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Invoice # <span className="text-red-500">*</span></label>
                      <input required type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2 text-sm" placeholder="INV-001" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Delivery Note # <span className="text-red-500">*</span></label>
                      <input required type="text" value={deliveryNote} onChange={e => setDeliveryNote(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2 text-sm" placeholder="DN-001" />
                    </div>
                  </div>
              )}

              <div className="grid grid-cols-2 gap-4 bg-indigo-50/50 p-4 rounded-lg border border-indigo-100">
                <div>
                  <label className="block text-xs font-semibold text-indigo-700 uppercase mb-1">Quantity Ordered</label>
                  <input required type="number" min="1" step="0.01" value={quantityOrdered} onChange={e => {
                      setQuantityOrdered(Number(e.target.value));
                      // If making a new invoice, default delivered to ordered
                      if (!initialData && !isOrder) setQuantity(Number(e.target.value));
                  }} className="w-full border border-indigo-200 rounded-lg p-2 text-sm" />
                </div>
                
                {!isOrder && (
                    <div className="animate-fade-in">
                        <label className="block text-xs font-semibold text-emerald-700 uppercase mb-1">Quantity Delivered <span className="text-red-500">*</span></label>
                        <input required type="number" min="1" step="0.01" value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="w-full border border-emerald-200 rounded-lg p-2 text-sm focus:ring-2 focus:ring-emerald-500 bg-white" />
                    </div>
                )}
                
                <div className={isOrder ? 'col-span-1' : 'col-span-2'}>
                  <label className="block text-xs font-semibold text-indigo-700 uppercase mb-1">Price / Litre</label>
                  <input required type="number" min="0.01" step="0.001" value={price} onChange={e => setPrice(Number(e.target.value))} className="w-full border border-indigo-200 rounded-lg p-2 text-sm" />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
               <div>
                   <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Payment Reference <span className="text-red-500">*</span></label>
                   <input required type="text" value={reference} onChange={e => setReference(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2 text-sm" placeholder="e.g. CHECK-12345, WIRE-9988" />
               </div>
               <div>
                   <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Remarks / Details</label>
                   <input type="text" value={details} onChange={e => setDetails(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2 text-sm" placeholder="e.g. Settlement for March invoices" />
               </div>
            </div>
          )}

          <div className="pt-4 border-t flex justify-between items-center">
            <div className="flex items-center gap-2 text-slate-600">
              <Calculator className="w-5 h-5" />
              <span className="text-sm font-medium">Estimated Value:</span>
            </div>
            {type === 'INVOICE' ? (
                 <div className="text-2xl font-bold text-indigo-600">${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            ) : (
                <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-emerald-600">$</span>
                    <input required type="number" min="0.01" step="0.01" value={total} onChange={e => setTotal(Number(e.target.value))} className="w-32 border-b-2 border-emerald-500 text-right text-xl font-bold text-emerald-600 outline-none focus:border-emerald-700 bg-transparent" placeholder="0.00" />
                </div>
            )}
          </div>

          <button type="submit" className={`w-full py-3 rounded-lg text-white font-bold shadow-lg transition-transform active:scale-[0.98] ${type === 'INVOICE' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-500 hover:bg-emerald-600'}`}>
            {type === 'INVOICE' 
                ? (isOrder ? 'Save Order' : 'Save Invoice') 
                : 'Record Payment'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TransactionModal;