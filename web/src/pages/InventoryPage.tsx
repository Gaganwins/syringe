import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type Location = { id: number; code: string; name: string };
type Lot = {
  id: number;
  lotNumber: string;
  quantity: string;
  status: string;
  item: { sku: string; name: string };
  location: { code: string };
};

export function InventoryPage() {
  const qc = useQueryClient();
  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data } = await client.get<Location[]>('/inventory/locations');
      return data;
    },
  });

  const { data: lots } = useQuery({
    queryKey: ['lots'],
    queryFn: async () => {
      const { data } = await client.get<Lot[]>('/inventory/lots');
      return data;
    },
  });

  const { data: items } = useQuery({
    queryKey: ['items'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; sku: string }[]>('/items');
      return data;
    },
  });

  const [itemId, setItemId] = useState<number | ''>('');
  const [locationId, setLocationId] = useState<number | ''>('');
  const [lotNumber, setLotNumber] = useState('');
  const [quantity, setQuantity] = useState('100');

  const receive = useMutation({
    mutationFn: async () => {
      await client.post('/inventory/receive', {
        itemId: Number(itemId),
        locationId: Number(locationId),
        lotNumber,
        quantity,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lots'] });
      setLotNumber('');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    receive.mutate();
  }

  return (
    <div>
      <h1>Inventory</h1>
      <section className="card">
        <h3>Receive stock (quarantine)</h3>
        <form className="form-stack" onSubmit={onSubmit}>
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
            Location
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select…</option>
              {locations?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lot number
            <input value={lotNumber} onChange={(e) => setLotNumber(e.target.value)} required />
          </label>
          <label>
            Quantity
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
          </label>
          <button type="submit" className="btn primary" disabled={receive.isPending}>
            Receive
          </button>
        </form>
      </section>
      <h2>Lots</h2>
      <table className="table">
        <thead>
          <tr>
            <th>Lot</th>
            <th>Item</th>
            <th>Location</th>
            <th>Qty</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {lots?.map((l) => (
            <tr key={l.id}>
              <td>{l.lotNumber}</td>
              <td>
                {l.item.sku} — {l.item.name}
              </td>
              <td>{l.location.code}</td>
              <td>{l.quantity}</td>
              <td>
                <span className={`badge ${l.status}`}>{l.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
