import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type PO = {
  id: number;
  poNumber: string;
  status: string;
  supplier: { name: string };
  lines: { id: number; item: { sku: string }; qtyOrdered: string; qtyReceived: string }[];
};

export function ProcurementPage() {
  const qc = useQueryClient();
  const { data: parties } = useQuery({
    queryKey: ['parties'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; code: string; type: string }[]>('/parties');
      return data?.filter((p) => p.type === 'SUPPLIER');
    },
  });
  const { data: items } = useQuery({
    queryKey: ['items'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; sku: string }[]>('/items');
      return data;
    },
  });

  const { data: orders } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: async () => {
      const { data } = await client.get<PO[]>('/procurement/purchase-orders');
      return data;
    },
  });

  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; code: string }[]>('/inventory/locations');
      return data;
    },
  });

  const [poNumber, setPoNumber] = useState('');
  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [itemId, setItemId] = useState<number | ''>('');
  const [qtyOrdered, setQtyOrdered] = useState('1000');

  const createPo = useMutation({
    mutationFn: async () => {
      await client.post('/procurement/purchase-orders', {
        poNumber,
        supplierId: Number(supplierId),
        orderDate: new Date().toISOString().slice(0, 10),
        lines: [{ itemId: Number(itemId), qtyOrdered }],
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      setPoNumber('');
    },
  });

  const [recvLineId, setRecvLineId] = useState<number | ''>('');
  const [recvQty, setRecvQty] = useState('100');
  const [recvLot, setRecvLot] = useState('');
  const [recvLoc, setRecvLoc] = useState<number | ''>('');

  const linesFlat = useMemo(() => {
    const rows: { poId: number; poNumber: string; lineId: number; sku: string; open: string }[] = [];
    orders?.forEach((po) => {
      po.lines.forEach((l) => {
        const open = (parseFloat(l.qtyOrdered) - parseFloat(l.qtyReceived)).toFixed(4);
        if (parseFloat(open) > 0) {
          rows.push({
            poId: po.id,
            poNumber: po.poNumber,
            lineId: l.id,
            sku: l.item.sku,
            open,
          });
        }
      });
    });
    return rows;
  }, [orders]);

  const receive = useMutation({
    mutationFn: async () => {
      await client.post('/procurement/receive', {
        lineId: Number(recvLineId),
        qty: recvQty,
        lotNumber: recvLot,
        locationId: Number(recvLoc),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      qc.invalidateQueries({ queryKey: ['lots'] });
      setRecvLot('');
    },
  });

  return (
    <div>
      <h1>Procurement</h1>
      <section className="card">
        <h3>Create purchase order</h3>
        <form
          className="form-stack"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPo.mutate();
          }}
        >
          <label>
            PO number
            <input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} required />
          </label>
          <label>
            Supplier
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {parties?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </select>
          </label>
          <label>
            Item
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {items?.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.sku}
                </option>
              ))}
            </select>
          </label>
          <label>
            Qty ordered
            <input value={qtyOrdered} onChange={(e) => setQtyOrdered(e.target.value)} required />
          </label>
          <button type="submit" className="btn primary" disabled={createPo.isPending}>
            Create PO
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Receive against PO line</h3>
        <form
          className="form-stack"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            receive.mutate();
          }}
        >
          <label>
            Line (open)
            <select
              value={recvLineId}
              onChange={(e) => setRecvLineId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {linesFlat.map((r) => (
                <option key={r.lineId} value={r.lineId}>
                  {r.poNumber} — {r.sku} (open {r.open})
                </option>
              ))}
            </select>
          </label>
          <label>
            Qty
            <input value={recvQty} onChange={(e) => setRecvQty(e.target.value)} required />
          </label>
          <label>
            New lot number
            <input value={recvLot} onChange={(e) => setRecvLot(e.target.value)} required />
          </label>
          <label>
            Location
            <select
              value={recvLoc}
              onChange={(e) => setRecvLoc(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {locations?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn primary" disabled={receive.isPending}>
            Receive
          </button>
        </form>
      </section>

      <h2>Purchase orders</h2>
      <table className="table">
        <thead>
          <tr>
            <th>PO</th>
            <th>Supplier</th>
            <th>Status</th>
            <th>Lines</th>
          </tr>
        </thead>
        <tbody>
          {orders?.map((po) => (
            <tr key={po.id}>
              <td>{po.poNumber}</td>
              <td>{po.supplier.name}</td>
              <td>{po.status}</td>
              <td>
                {po.lines.map((l) => (
                  <div key={l.id}>
                    {l.item.sku}: {l.qtyReceived} / {l.qtyOrdered}
                  </div>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
