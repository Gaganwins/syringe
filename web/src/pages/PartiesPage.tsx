import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type Party = { id: number; code: string; name: string; type: string };

export function PartiesPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['parties'],
    queryFn: async () => {
      const { data: rows } = await client.get<Party[]>('/parties');
      return rows;
    },
  });

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<'SUPPLIER' | 'CUSTOMER'>('SUPPLIER');

  const create = useMutation({
    mutationFn: async () => {
      await client.post('/parties', { code, name, type });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['parties'] });
      setCode('');
      setName('');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <div>
      <h1>Parties</h1>
      <form className="card form-row" onSubmit={onSubmit}>
        <input placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} required />
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <select value={type} onChange={(e) => setType(e.target.value as 'SUPPLIER' | 'CUSTOMER')}>
          <option value="SUPPLIER">Supplier</option>
          <option value="CUSTOMER">Customer</option>
        </select>
        <button type="submit" className="btn primary" disabled={create.isPending}>
          Add party
        </button>
      </form>
      <table className="table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Name</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {data?.map((p) => (
            <tr key={p.id}>
              <td>{p.code}</td>
              <td>{p.name}</td>
              <td>{p.type}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
