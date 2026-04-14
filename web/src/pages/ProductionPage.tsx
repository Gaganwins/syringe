import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type Order = {
  id: number;
  orderNumber: string;
  batchNumber: string;
  status: string;
  plannedQty: string;
  producedQty: string;
  finishedGoodItem: { sku: string };
};

export function ProductionPage() {
  const qc = useQueryClient();
  const { data: items } = useQuery({
    queryKey: ['items'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; sku: string; type: string }[]>('/items');
      return data?.filter((i) => i.type === 'FG');
    },
  });

  const { data: orders } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => {
      const { data } = await client.get<Order[]>('/production/orders');
      return data;
    },
  });

  const { data: lots } = useQuery({
    queryKey: ['lots-available'],
    queryFn: async () => {
      const { data } = await client.get<
        { id: number; lotNumber: string; quantity: string; status: string; item: { sku: string } }[]
      >('/inventory/lots');
      return data?.filter((l) => l.status === 'AVAILABLE');
    },
  });

  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; code: string }[]>('/inventory/locations');
      return data;
    },
  });

  const [orderNumber, setOrderNumber] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [fgId, setFgId] = useState<number | ''>('');
  const [plannedQty, setPlannedQty] = useState('5000');

  const create = useMutation({
    mutationFn: async () => {
      await client.post('/production/orders', {
        orderNumber,
        batchNumber,
        finishedGoodItemId: Number(fgId),
        plannedQty,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['production-orders'] });
    },
  });

  const [releaseId, setReleaseId] = useState<number | ''>('');
  const [startId, setStartId] = useState<number | ''>('');

  const release = useMutation({
    mutationFn: async () => {
      await client.post(`/production/orders/${releaseId}/release`, {});
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['production-orders'] }),
  });

  const start = useMutation({
    mutationFn: async () => {
      await client.post(`/production/orders/${startId}/start`, {});
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['production-orders'] }),
  });

  const [completeId, setCompleteId] = useState<number | ''>('');
  const [consLotId, setConsLotId] = useState<number | ''>('');
  const [consQty, setConsQty] = useState('100');
  const [outputQty, setOutputQty] = useState('95');
  const [fgLoc, setFgLoc] = useState<number | ''>('');

  const complete = useMutation({
    mutationFn: async () => {
      await client.post(`/production/orders/${completeId}/complete`, {
        consumptions: [{ inventoryLotId: Number(consLotId), quantity: consQty }],
        outputQty,
        fgLocationId: Number(fgLoc),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['production-orders'] });
      qc.invalidateQueries({ queryKey: ['lots'] });
      qc.invalidateQueries({ queryKey: ['lots-available'] });
    },
  });

  return (
    <div>
      <h1>Production</h1>
      <section className="card">
        <h3>Create order</h3>
        <form
          className="form-stack"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <label>
            Order number
            <input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
          </label>
          <label>
            Batch / FG lot number
            <input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} required />
          </label>
          <label>
            Finished good
            <select value={fgId} onChange={(e) => setFgId(e.target.value ? Number(e.target.value) : '')} required>
              <option value="">Select…</option>
              {items?.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.sku}
                </option>
              ))}
            </select>
          </label>
          <label>
            Planned qty
            <input value={plannedQty} onChange={(e) => setPlannedQty(e.target.value)} required />
          </label>
          <button type="submit" className="btn primary" disabled={create.isPending}>
            Create
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Release &amp; start</h3>
        <div className="form-row">
          <select value={releaseId} onChange={(e) => setReleaseId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">Release order…</option>
            {orders?.filter((o) => o.status === 'DRAFT').map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderNumber}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={() => release.mutate()} disabled={!releaseId}>
            Release
          </button>
        </div>
        <div className="form-row">
          <select value={startId} onChange={(e) => setStartId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">Start order…</option>
            {orders?.filter((o) => o.status === 'RELEASED').map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderNumber}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={() => start.mutate()} disabled={!startId}>
            Start
          </button>
        </div>
      </section>

      <section className="card">
        <h3>Complete (consume + FG output)</h3>
        <form
          className="form-stack"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            complete.mutate();
          }}
        >
          <label>
            Order
            <select
              value={completeId}
              onChange={(e) => setCompleteId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {orders
                ?.filter((o) => o.status === 'IN_PROGRESS' || o.status === 'RELEASED')
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} ({o.status})
                  </option>
                ))}
            </select>
          </label>
          <label>
            Component lot (available)
            <select
              value={consLotId}
              onChange={(e) => setConsLotId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {lots?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lotNumber} — {l.item.sku} ({l.quantity})
                </option>
              ))}
            </select>
          </label>
          <label>
            Consumed qty
            <input value={consQty} onChange={(e) => setConsQty(e.target.value)} required />
          </label>
          <label>
            FG output qty
            <input value={outputQty} onChange={(e) => setOutputQty(e.target.value)} required />
          </label>
          <label>
            FG location
            <select value={fgLoc} onChange={(e) => setFgLoc(e.target.value ? Number(e.target.value) : '')} required>
              <option value="">Select…</option>
              {locations?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn primary" disabled={complete.isPending}>
            Complete
          </button>
        </form>
      </section>

      <h2>Orders</h2>
      <table className="table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Batch</th>
            <th>FG</th>
            <th>Status</th>
            <th>Planned / Produced</th>
          </tr>
        </thead>
        <tbody>
          {orders?.map((o) => (
            <tr key={o.id}>
              <td>{o.orderNumber}</td>
              <td>{o.batchNumber}</td>
              <td>{o.finishedGoodItem.sku}</td>
              <td>{o.status}</td>
              <td>
                {o.producedQty} / {o.plannedQty}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
