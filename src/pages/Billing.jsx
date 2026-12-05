import { useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { localToday } from '../utils/date';
import { Header } from '../components/Header';
import { Plus, Search, Eye, Trash2, X, Printer, CheckCircle, Edit } from 'lucide-react';

const initialInvoices = [
  {
    id: 'INV-2026-001',
    jobId: 'JOB-001',
    customer: 'สมชาย ใจดี',
    phone: '081-234-5678',
    vehicleModel: 'Honda Wave 110i',
    licensePlate: '1กข 1234',
    date: '2026-05-23',
    items: [
      { description: 'ค่าแรง - ถ่ายน้ำมันเครื่อง', qty: 1, unit: 'งาน', unitPrice: 100 },
      { description: 'น้ำมันเครื่อง Castrol 4T 10W-40', qty: 1, unit: 'ลิตร', unitPrice: 120 },
      { description: 'ค่าแรง - เช็คเบรก', qty: 1, unit: 'งาน', unitPrice: 80 },
      { description: 'ผ้าเบรกหน้า Honda Wave', qty: 1, unit: 'ชุด', unitPrice: 250 },
    ],
    status: 'ชำระแล้ว',
    paymentMethod: 'เงินสด',
    type: 'receipt',
  },
  {
    id: 'INV-2026-002',
    jobId: 'JOB-003',
    customer: 'มานะ ขยันดี',
    phone: '085-555-1234',
    vehicleModel: 'Honda PCX 150',
    licensePlate: '3คง 9012',
    date: '2026-05-23',
    items: [
      { description: 'ค่าแรง - เปลี่ยนยางหลัง', qty: 1, unit: 'งาน', unitPrice: 150 },
      { description: 'ยางนอกหลัง IRC 80/90-17', qty: 1, unit: 'เส้น', unitPrice: 750 },
      { description: 'ยางใน', qty: 1, unit: 'เส้น', unitPrice: 80 },
    ],
    status: 'รอชำระ',
    paymentMethod: '',
    type: 'invoice',
  },
];

const emptyItem = { description: '', qty: 1, unit: 'งาน', unitPrice: 0 };

const initialForm = {
  jobId: '',
  customer: '',
  phone: '',
  vehicleModel: '',
  licensePlate: '',
  items: [{ ...emptyItem }],
  paymentMethod: 'เงินสด',
  type: 'receipt',
};

const calcTotal = (items) => items.reduce((sum, i) => sum + (Number(i.qty) * Number(i.unitPrice)), 0);

export const Billing = () => {
  const [invoices, setInvoices] = useLocalStorage('motofix_invoices', initialInvoices);
  const [settings] = useLocalStorage('motofix_settings', {
    storeName: 'บริษัท โอ๊โท โมโต เวลธ์ จำกัด',
    address: '14 ซอย ฉิมพลี 3 แขวงฉิมพลี เขตตลิ่งชัน กรุงเทพฯ 10170',
    phone: '0655618065',
    taxId: '0105569118640',
    invoicePrefix: 'INV-',
    receiptPrefix: 'REC-',
  });
  const [inventoryParts] = useLocalStorage('motofix_inventory', []);
  const todayDate = localToday();
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState(todayDate);
  const [endDate, setEndDate] = useState(todayDate);
  const [filterType, setFilterType] = useState('all');
  const [modalMode, setModalMode] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [formData, setFormData] = useState(initialForm);

  const filtered = invoices.filter(inv => {
    const matchSearch = inv.id.includes(search) || inv.customer.includes(search) || inv.jobId.includes(search);
    let matchDate = true;
    if (startDate) matchDate = matchDate && inv.date >= startDate;
    if (endDate) matchDate = matchDate && inv.date <= endDate;
    const matchType = filterType === 'all' || inv.type === filterType;
    return matchSearch && matchDate && matchType;
  });

  const openModal = (mode, inv = null) => {
    setModalMode(mode);
    if (mode === 'summary') return;
    if (inv) {
      setSelectedId(inv.id);
      setFormData({
        jobId: inv.jobId,
        customer: inv.customer,
        phone: inv.phone,
        vehicleModel: inv.vehicleModel,
        licensePlate: inv.licensePlate,
        items: inv.items,
        paymentMethod: inv.paymentMethod || 'เงินสด',
        type: inv.type || 'receipt',
      });
    } else {
      setSelectedId(null);
      
      // Calculate next jobId
      let maxJobNumber = 0;
      invoices.forEach(inv => {
        if (inv.jobId) {
          const match = inv.jobId.match(/-(\d+)$/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxJobNumber) maxJobNumber = num;
          }
        }
      });
      const nextJobId = `JOB-${String(maxJobNumber + 1).padStart(3, '0')}`;
      
      setFormData({ ...initialForm, jobId: nextJobId });
    }
  };

  const closeModal = () => setModalMode(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, field, value) => {
    setFormData(prev => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      
      // Auto-fill price and unit if description matches an inventory item
      if (field === 'description' && inventoryParts) {
        const matchedPart = inventoryParts.find(p => p.name === value);
        if (matchedPart) {
          items[index].unitPrice = matchedPart.sellPrice;
          items[index].unit = matchedPart.unit;
        }
      }
      
      return { ...prev, items };
    });
  };

  const addItem = () => setFormData(prev => ({ ...prev, items: [...prev.items, { ...emptyItem }] }));
  const removeItem = (i) => setFormData(prev => ({ ...prev, items: prev.items.filter((_, idx) => idx !== i) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (modalMode === 'edit') {
      setInvoices(invoices.map(inv =>
        inv.id === selectedId ? { ...inv, ...formData } : inv
      ));
    } else {
      const typePrefix = formData.type === 'receipt' ? (settings.receiptPrefix || 'REC-') : (settings.invoicePrefix || 'INV-');
      const today = localToday();
      const year = today.slice(0, 4);
      const sameTypeInvoices = invoices.filter(i => i.type === formData.type);

      // นับเลขต่อจากเอกสารประเภทเดียวกันของปีนี้เท่านั้น (ขึ้นปีใหม่เริ่ม 001)
      let maxNumber = 0;
      const yearPattern = new RegExp(`-${year}-(\\d+)$`);
      sameTypeInvoices.forEach(inv => {
        const match = inv.id.match(yearPattern);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNumber) maxNumber = num;
        }
      });

      const newId = `${typePrefix}${year}-${String(maxNumber + 1).padStart(3, '0')}`;

      const newInv = {
        id: newId,
        ...formData,
        date: today,
        status: formData.type === 'receipt' ? 'ชำระแล้ว' : 'รอชำระ',
      };
      setInvoices([newInv, ...invoices]);

      // LINE Notify Logic
      if (settings.lineChannelToken && settings.lineTargetId) {
        const total = calcTotal(newInv.items).toLocaleString();
        const typeName = newInv.type === 'receipt' ? 'ใบเสร็จรับเงิน' : 'ใบแจ้งหนี้';
        const itemsList = newInv.items.map(item => `- ${item.description} (x${item.qty})`).join('\n');

        // สรุปยอดใบเสร็จของวันนี้ แยกตามวิธีชำระ (รวมใบที่เพิ่งออก)
        const todayReceipts = [newInv, ...invoices].filter(i => i.type === 'receipt' && i.date === newInv.date);
        const sumReceipts = (list) => list.reduce((s, i) => s + calcTotal(i.items), 0);
        const cashTotal = sumReceipts(todayReceipts.filter(i => (i.paymentMethod || 'เงินสด') === 'เงินสด'));
        const transferTotal = sumReceipts(todayReceipts.filter(i => i.paymentMethod === 'โอนเงิน'));
        const cardTotal = sumReceipts(todayReceipts.filter(i => i.paymentMethod === 'บัตรเครดิต'));
        const dailySummary = [
          `สรุปยอดวันนี้ (${newInv.date})`,
          `เงินสด: ฿${cashTotal.toLocaleString()}`,
          `เงินโอน: ฿${transferTotal.toLocaleString()}`,
          ...(cardTotal > 0 ? [`บัตรเครดิต: ฿${cardTotal.toLocaleString()}`] : []),
          `รวมทั้งหมด: ฿${sumReceipts(todayReceipts).toLocaleString()}`,
        ].join('\n');

        const message = `\n[ออก${typeName}ใหม่]\nรหัส: ${newInv.id}\nลูกค้า: ${newInv.customer}\nรถ: ${newInv.vehicleModel} (${newInv.licensePlate})\n\nรายการ:\n${itemsList}\n\nยอดรวม: ฿${total}\nวิธีชำระ: ${newInv.paymentMethod || '-'}\nสถานะ: ${newInv.status}\n\n--------------------\n${dailySummary}`;

        const notifyUrl = window.location.hostname.includes('netlify.app') 
          ? '/.netlify/functions/notify' 
          : '/api/notify';

        fetch(notifyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            channelToken: settings.lineChannelToken, 
            targetId: settings.lineTargetId, 
            message 
          })
        })
          .then(async res => {
            if (!res.ok) {
              const detail = await res.text().catch(() => '');
              throw new Error(`HTTP ${res.status} ${detail}`);
            }
          })
          .catch(err => {
            console.error('LINE Messaging API Error:', err);
            alert(`บันทึก ${newInv.id} เรียบร้อย แต่ส่งข้อความเข้า LINE ไม่สำเร็จ\nกรุณาตรวจสอบ LINE Target ID / Token ในหน้าตั้งค่า และบอทยังอยู่ในกลุ่ม\n\nรายละเอียด: ${err.message}`);
          });
      }
    }
    closeModal();
  };

  const markAsPaid = (id) => {
    setInvoices(invoices.map(inv => inv.id === id ? { ...inv, status: 'ชำระแล้ว' } : inv));
  };

  const handleDelete = (id) => {
    if (window.confirm('ต้องการลบเอกสารนี้ใช่หรือไม่?')) {
      setInvoices(invoices.filter(inv => inv.id !== id));
    }
  };

  const todayReceiptsTotal = invoices.filter(i => i.type === 'receipt' && i.date === todayDate).reduce((s, inv) => s + calcTotal(inv.items), 0);
  const totalReceipts = filtered.filter(i => i.type === 'receipt').reduce((s, inv) => s + calcTotal(inv.items), 0);
  const totalInvoices = filtered.filter(i => i.type === 'invoice').reduce((s, inv) => s + calcTotal(inv.items), 0);

  const isView = modalMode === 'view';
  const currentInvoice = isView ? invoices.find(i => i.id === selectedId) : null;

  return (
    <div className="animate-fade-in">
      <Header title="ระบบคิดเงิน" />

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ borderTop: '4px solid #3b82f6' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>ยอดรวมใบเสร็จ (วันนี้)</p>
          <h2 style={{ fontSize: '1.75rem', marginBottom: 0, color: '#3b82f6' }}>฿{todayReceiptsTotal.toLocaleString()}</h2>
        </div>
        <div className="glass-panel" style={{ borderTop: '4px solid var(--success)' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>ยอดรวมใบเสร็จรับเงิน</p>
          <h2 style={{ fontSize: '1.75rem', marginBottom: 0, color: 'var(--success)' }}>฿{totalReceipts.toLocaleString()}</h2>
        </div>
        <div className="glass-panel" style={{ borderTop: '4px solid var(--warning)' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>ยอดรวมใบแจ้งหนี้</p>
          <h2 style={{ fontSize: '1.75rem', marginBottom: 0, color: 'var(--warning)' }}>฿{totalInvoices.toLocaleString()}</h2>
        </div>
        <div className="glass-panel" style={{ borderTop: '4px solid var(--primary)' }}>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>จำนวนเอกสารทั้งหมด</p>
          <h2 style={{ fontSize: '1.75rem', marginBottom: 0 }}>{filtered.length} ใบ</h2>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
              <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input type="text" className="form-control" placeholder="ค้นหาเลขที่, ชื่อลูกค้า..." style={{ paddingLeft: '2.5rem' }} value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <select className="form-control" value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="all">ทุกประเภท</option>
                <option value="invoice">ใบแจ้งหนี้</option>
                <option value="receipt">ใบเสร็จรับเงิน</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>ตั้งแต่:</span>
              <input type="date" className="form-control" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: '140px' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>ถึง:</span>
              <input type="date" className="form-control" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: '140px' }} />
            </div>
            {(startDate || endDate || search || filterType !== 'all') && (
              <button className="btn btn-secondary" onClick={() => { setSearch(''); setStartDate(''); setEndDate(''); setFilterType('all'); }} style={{ padding: '0.4rem 0.8rem', fontSize: '0.875rem' }}>
                ล้างตัวกรอง
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '1rem', flexShrink: 0 }}>
            <button className="btn btn-secondary" onClick={() => openModal('summary')} style={{ borderColor: 'var(--success)', color: 'var(--success)' }}>
              <Printer size={18} /> พิมพ์ใบนำส่งเงิน
            </button>
            <button className="btn btn-primary" onClick={() => openModal('add')}>
              <Plus size={18} /> ออกเอกสารใหม่
            </button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>เลขที่เอกสาร</th>
                <th>ประเภท</th>
                <th>อ้างอิงงาน</th>
                <th>วันที่</th>
                <th>ลูกค้า</th>
                <th>ยอดรวม</th>
                <th>วิธีชำระ</th>
                <th>สถานะ</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(inv => (
                <tr key={inv.id}>
                  <td style={{ fontWeight: 500, color: 'var(--primary)' }}>{inv.id}</td>
                  <td>
                    {inv.type === 'receipt' 
                      ? <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>ใบเสร็จรับเงิน</span>
                      : <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)' }}>ใบแจ้งหนี้</span>
                    }
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{inv.jobId}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{inv.date}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{inv.customer}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{inv.vehicleModel} · {inv.licensePlate}</div>
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>฿{calcTotal(inv.items).toLocaleString()}</td>
                  <td>
                    {inv.paymentMethod ? (
                      <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>{inv.paymentMethod}</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>-</span>
                    )}
                  </td>
                  <td>
                    {inv.status === 'ชำระแล้ว'
                      ? <span className="badge badge-completed">{inv.status}</span>
                      : <span className="badge badge-pending">{inv.status}</span>
                    }
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => openModal('view', inv)} title="ดูเอกสาร"><Eye size={14} /></button>
                      <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--primary)', borderColor: 'rgba(99,102,241,0.3)' }} onClick={() => openModal('edit', inv)} title="แก้ไขเอกสาร"><Edit size={14} /></button>
                      {inv.status === 'รอชำระ' && (
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--success)', borderColor: 'rgba(16,185,129,0.3)' }} onClick={() => markAsPaid(inv.id)} title="ยืนยันการชำระเงิน">
                          <CheckCircle size={14} />
                        </button>
                      )}
                      <button className="btn btn-danger" style={{ padding: '0.4rem' }} onClick={() => handleDelete(inv.id)} title="ลบ"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>ไม่พบเอกสาร</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: View Invoice */}
      {isView && currentInvoice && (
        <div className="modal-backdrop animate-fade-in" onClick={closeModal}>
          <div className="glass-panel modal-content print-area print-slip" onClick={e => e.stopPropagation()} style={{ maxWidth: '680px', background: '#1e2128', backdropFilter: 'none' }}>
            <button className="modal-close" onClick={closeModal}><X size={24} /></button>

            {/* Invoice Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div>
                  <h2 style={{ marginBottom: '0.25rem', fontSize: '1.25rem' }}>{settings.storeName}</h2>
                  <p style={{ fontSize: '0.8rem', marginBottom: '0.1rem', maxWidth: '300px', whiteSpace: 'pre-wrap' }}>{settings.address}</p>
                  <p style={{ fontSize: '0.8rem', marginBottom: '0.1rem' }}>โทร: {settings.phone}</p>
                  {settings.taxId && <p style={{ fontSize: '0.8rem', marginBottom: 0 }}>เลขประจำตัวผู้เสียภาษี: {settings.taxId}</p>}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <h2 style={{ marginBottom: '0.5rem', color: 'var(--primary)', fontSize: '1.5rem' }}>
                  {currentInvoice.type === 'invoice' ? 'ใบแจ้งหนี้' : 'ใบเสร็จรับเงิน'}
                </h2>
                <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>{currentInvoice.id}</p>
                <p style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>วันที่: <strong>{currentInvoice.date}</strong></p>
                <p style={{ fontSize: '0.875rem', marginBottom: 0 }}>อ้างอิง: <span style={{ color: 'var(--primary)' }}>{currentInvoice.jobId}</span></p>
              </div>
            </div>

            {/* Customer Info */}
            <div style={{ background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div><span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>ลูกค้า</span><p style={{ margin: 0, fontWeight: 500 }}>{currentInvoice.customer}</p></div>
                <div><span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>เบอร์โทร</span><p style={{ margin: 0 }}>{currentInvoice.phone}</p></div>
              </div>
            </div>

            {/* Items Table */}
            <table style={{ marginBottom: '1rem' }}>
              <thead>
                <tr>
                  <th>รายการ</th>
                  <th style={{ textAlign: 'center' }}>จำนวน</th>
                  <th style={{ textAlign: 'center' }}>หน่วย</th>
                  <th style={{ textAlign: 'right' }}>ราคา/หน่วย</th>
                  <th style={{ textAlign: 'right' }}>รวม</th>
                </tr>
              </thead>
              <tbody>
                {currentInvoice.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.description}</td>
                    <td style={{ textAlign: 'center' }}>{item.qty}</td>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)' }}>{item.unit}</td>
                    <td style={{ textAlign: 'right' }}>฿{Number(item.unitPrice).toLocaleString()}</td>
                    <td style={{ textAlign: 'right', fontWeight: 500 }}>฿{(item.qty * item.unitPrice).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Total */}
            <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ minWidth: '200px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>ยอดรวม</span>
                  <span>฿{calcTotal(currentInvoice.items).toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700, color: 'var(--success)', borderTop: '1px solid var(--glass-border)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                  <span>ยอดสุทธิ</span>
                  <span>฿{calcTotal(currentInvoice.items).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
              <div className="no-print">
                {currentInvoice.status === 'ชำระแล้ว'
                  ? <span className="badge badge-completed">ชำระแล้ว {currentInvoice.paymentMethod && `(${currentInvoice.paymentMethod})`}</span>
                  : <span className="badge badge-pending">รอชำระเงิน</span>
                }
              </div>
              <div className="no-print" style={{ display: 'flex', gap: '0.75rem' }}>
                <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={16} /> พิมพ์</button>
                <button className="btn btn-primary" onClick={closeModal}>ปิดหน้าต่าง</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Invoice */}
      {(modalMode === 'add' || modalMode === 'edit') && (
        <div className="modal-backdrop animate-fade-in" onClick={closeModal}>
          <div className="glass-panel modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '680px', background: '#1e2128', backdropFilter: 'none' }}>
            <button className="modal-close" onClick={closeModal}><X size={24} /></button>
            <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>{modalMode === 'edit' ? 'แก้ไขเอกสาร' : 'ออกเอกสารใหม่'}</h2>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">ประเภทเอกสาร</label>
                  <div style={{ display: 'flex', gap: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="radio" name="type" value="invoice" checked={formData.type === 'invoice'} onChange={handleChange} disabled={modalMode === 'edit'} />
                      ใบแจ้งหนี้
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input type="radio" name="type" value="receipt" checked={formData.type === 'receipt'} onChange={handleChange} disabled={modalMode === 'edit'} />
                      ใบเสร็จรับเงิน
                    </label>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">อ้างอิงรหัสงาน</label>
                  <input type="text" name="jobId" value={formData.jobId} onChange={handleChange} className="form-control" placeholder="เช่น JOB-001" />
                </div>
                <div className="form-group">
                  <label className="form-label">ชื่อลูกค้า</label>
                  <input type="text" name="customer" value={formData.customer} onChange={handleChange} className="form-control" required placeholder="สมชาย ใจดี" />
                </div>
                <div className="form-group">
                  <label className="form-label">เบอร์โทร</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} className="form-control" placeholder="08x-xxx-xxxx" />
                </div>
                <div className="form-group">
                  <label className="form-label">ยี่ห้อ/รุ่นรถ</label>
                  <input type="text" name="vehicleModel" value={formData.vehicleModel} onChange={handleChange} className="form-control" placeholder="Honda Wave 110i" />
                </div>
                <div className="form-group">
                  <label className="form-label">ป้ายทะเบียน</label>
                  <input type="text" name="licensePlate" value={formData.licensePlate} onChange={handleChange} className="form-control" placeholder="1กข 1234" />
                </div>
                <div className="form-group">
                  <label className="form-label">วิธีชำระเงิน</label>
                  <select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className="form-control">
                    <option value="เงินสด">เงินสด</option>
                    <option value="โอนเงิน">โอนเงิน</option>
                    <option value="บัตรเครดิต">บัตรเครดิต</option>
                  </select>
                </div>
              </div>

              {/* Line Items */}
              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1.25rem', marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>รายการ</h3>
                  <button type="button" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem' }} onClick={addItem}>
                    <Plus size={14} /> เพิ่มรายการ
                  </button>
                </div>
                
                <datalist id="inventory-items">
                  {inventoryParts && inventoryParts.map(p => (
                    <option key={p.id} value={p.name} />
                  ))}
                </datalist>

                {formData.items.map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr 1fr auto', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <select 
                        className="form-control" 
                        onChange={e => {
                          if (e.target.value) {
                            handleItemChange(i, 'description', e.target.value);
                            e.target.value = ''; // Reset select after picking
                          }
                        }}
                        style={{ width: '38px', padding: '0 0.2rem', cursor: 'pointer' }}
                        title="เลือกจากคลังอะไหล่"
                      >
                        <option value="">+</option>
                        <optgroup label="เลือกจากคลังอะไหล่">
                          {inventoryParts && inventoryParts.map(p => (
                            <option key={p.id} value={p.name}>{p.name} (฿{p.sellPrice})</option>
                          ))}
                        </optgroup>
                      </select>
                      <input type="text" value={item.description} onChange={e => handleItemChange(i, 'description', e.target.value)} list="inventory-items" className="form-control" required placeholder="รายการ (พิมพ์เอง หรือเลือก)..." style={{ fontSize: '0.875rem', flex: 1 }} />
                    </div>
                    <input type="number" value={item.qty} onChange={e => handleItemChange(i, 'qty', e.target.value)} className="form-control" required min="1" placeholder="จำนวน" style={{ fontSize: '0.875rem' }} />
                    <input type="text" value={item.unit} onChange={e => handleItemChange(i, 'unit', e.target.value)} className="form-control" placeholder="หน่วย" style={{ fontSize: '0.875rem' }} />
                    <input type="number" value={item.unitPrice} onChange={e => handleItemChange(i, 'unitPrice', e.target.value)} className="form-control" required min="0" placeholder="ราคา" style={{ fontSize: '0.875rem' }} />
                    <button type="button" onClick={() => removeItem(i)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: '0.25rem' }} disabled={formData.items.length === 1}>
                      <X size={16} />
                    </button>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--success)', fontSize: '1.1rem' }}>
                    ยอดรวม: ฿{calcTotal(formData.items).toLocaleString()}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal}>ยกเลิก</button>
                <button type="submit" className="btn btn-primary">{modalMode === 'edit' ? 'บันทึกการแก้ไข' : (formData.type === 'invoice' ? 'ออกใบแจ้งหนี้' : 'ออกใบเสร็จ')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Summary Report (ใบนำส่งเงิน) */}
      {modalMode === 'summary' && (
        <div className="modal-backdrop animate-fade-in" onClick={closeModal}>
          <div className="glass-panel modal-content print-area print-a4" onClick={e => e.stopPropagation()} style={{ maxWidth: '750px', background: '#1e2128', backdropFilter: 'none' }}>
            <button className="modal-close no-print" onClick={closeModal}><X size={24} /></button>
            
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>ใบนำส่งเงิน (สรุปยอดประจำวัน)</h2>
              <p style={{ color: 'var(--text-muted)' }}>
                {startDate && endDate ? `ตั้งแต่วันที่ ${startDate} ถึง ${endDate}` : (startDate ? `ตั้งแต่วันที่ ${startDate}` : (endDate ? `ถึงวันที่ ${endDate}` : 'ทั้งหมด'))}
              </p>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--text-main)' }}>
                    <th style={{ textAlign: 'left', padding: '0.5rem' }}>เลขที่ใบเสร็จ</th>
                    <th style={{ textAlign: 'left', padding: '0.5rem' }}>วันที่</th>
                    <th style={{ textAlign: 'left', padding: '0.5rem' }}>ลูกค้า</th>
                    <th style={{ textAlign: 'left', padding: '0.5rem' }}>วิธีชำระ</th>
                    <th style={{ textAlign: 'right', padding: '0.5rem' }}>ยอดรวม</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.filter(i => i.type === 'receipt').map(inv => (
                    <tr key={inv.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                      <td style={{ padding: '0.5rem' }}>{inv.id}</td>
                      <td style={{ padding: '0.5rem' }}>{inv.date}</td>
                      <td style={{ padding: '0.5rem' }}>{inv.customer}</td>
                      <td style={{ padding: '0.5rem' }}>{inv.paymentMethod || 'เงินสด'}</td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>฿{calcTotal(inv.items).toLocaleString()}</td>
                    </tr>
                  ))}
                  {filtered.filter(i => i.type === 'receipt').length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1rem' }}>ไม่มีข้อมูล</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.15)', borderRadius: '8px' }}>
                <h4 style={{ marginBottom: '1rem' }}>สรุปตามประเภทการชำระเงิน</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>เงินสด:</span>
                  <strong>฿{filtered.filter(i => i.type === 'receipt' && (i.paymentMethod === 'เงินสด' || !i.paymentMethod)).reduce((s, i) => s + calcTotal(i.items), 0).toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>โอนเงิน:</span>
                  <strong>฿{filtered.filter(i => i.type === 'receipt' && i.paymentMethod === 'โอนเงิน').reduce((s, i) => s + calcTotal(i.items), 0).toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span>บัตรเครดิต:</span>
                  <strong>฿{filtered.filter(i => i.type === 'receipt' && i.paymentMethod === 'บัตรเครดิต').reduce((s, i) => s + calcTotal(i.items), 0).toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--text-muted)' }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>ยอดรวมทั้งหมด:</span>
                  <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--success)' }}>฿{totalReceipts.toLocaleString()}</span>
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
                <div style={{ width: '200px', borderBottom: '1px solid var(--text-main)', marginBottom: '0.5rem' }}></div>
                <p style={{ margin: 0 }}>ผู้ส่งเงิน / ผู้สรุปยอด</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>(วันที่ ................................)</p>
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button className="btn btn-secondary" onClick={() => window.print()}><Printer size={16} /> พิมพ์ใบนำส่ง</button>
              <button className="btn btn-primary" onClick={closeModal}>ปิดหน้าต่าง</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
