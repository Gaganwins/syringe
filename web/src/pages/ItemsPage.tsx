import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type Item = {
  id: number;
  sku: string;
  name: string;
  type: string;
  uom: string;
};

export function ItemsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ['items'],
    queryFn: async () => {
      const { data: rows } = await client.get<Item[]>('/items');
      return rows;
    },
  });

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<'RAW' | 'WIP' | 'FG'>('RAW');

  const create = useMutation({
    mutationFn: async () => {
      await client.post('/items', { sku, name, type, uom: 'EA' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['items'] });
      setSku('');
      setName('');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  if (isLoading) {
    return <p>Loading…</p>;
  }
  if (error) {
    return <p className="error">Failed to load items.</p>;
  }

  return (
    <div>
      <h1>Items</h1>
      <form className="card form-row" onSubmit={onSubmit}>
        <input placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} required />
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <select value={type} onChange={(e) => setType(e.target.value as 'RAW' | 'WIP' | 'FG')}>
          <option value="RAW">RAW</option>
          <option value="WIP">WIP</option>
          <option value="FG">FG</option>
        </select>
        <button type="submit" className="btn primary" disabled={create.isPending}>
          Add item
        </button>
      </form>
      <table className="table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Name</th>
            <th>Type</th>
            <th>UoM</th>
          </tr>
        </thead>
        <tbody>
          {data?.map((i) => (
            <tr key={i.id}>
              <td>{i.sku}</td>
              <td>{i.name}</td>
              <td>{i.type}</td>
              <td>{i.uom}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
