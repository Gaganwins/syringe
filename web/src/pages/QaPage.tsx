import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { FormEvent } from 'react';
import client from '../api/client';

type Release = {
  id: number;
  status: string;
  inventoryLot: { lotNumber: string; status: string; item: { sku: string } };
  submittedBy: { email: string };
  reviewedBy: { email: string } | null;
};

export function QaPage() {
  const qc = useQueryClient();
  const { data: lots } = useQuery({
    queryKey: ['lots-q'],
    queryFn: async () => {
      const { data } = await client.get<{ id: number; lotNumber: string; status: string }[]>(
        '/inventory/lots',
      );
      return data?.filter((l) => l.status === 'QUARANTINE');
    },
  });

  const { data: releases } = useQuery({
    queryKey: ['batch-releases'],
    queryFn: async () => {
      const { data } = await client.get<Release[]>('/qa/batch-releases');
      return data;
    },
  });

  const [lotId, setLotId] = useState<number | ''>('');

  const request = useMutation({
    mutationFn: async () => {
      await client.post('/qa/batch-releases', { inventoryLotId: Number(lotId) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batch-releases'] });
    },
  });

  const [approveId, setApproveId] = useState<number | ''>('');
  const [rejectId, setRejectId] = useState<number | ''>('');

  const approve = useMutation({
    mutationFn: async () => {
      await client.post(`/qa/batch-releases/${approveId}/approve`, {});
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batch-releases'] });
      qc.invalidateQueries({ queryKey: ['lots'] });
      qc.invalidateQueries({ queryKey: ['lots-available'] });
    },
  });

  const reject = useMutation({
    mutationFn: async () => {
      await client.post(`/qa/batch-releases/${rejectId}/reject`, {});
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batch-releases'] });
      qc.invalidateQueries({ queryKey: ['lots'] });
    },
  });

  return (
    <div>
      <h1>QA batch release</h1>
      <section className="card">
        <h3>Request release (quarantine lot)</h3>
        <form
          className="form-row"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            request.mutate();
          }}
        >
          <select value={lotId} onChange={(e) => setLotId(e.target.value ? Number(e.target.value) : '')} required>
            <option value="">Select lot…</option>
            {lots?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.lotNumber}
              </option>
            ))}
          </select>
          <button type="submit" className="btn primary" disabled={request.isPending}>
            Submit for QA
          </button>
        </form>
      </section>

      <section className="card">
        <h3>Review (QA manager)</h3>
        <div className="form-row">
          <select
            value={approveId}
            onChange={(e) => setApproveId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Approve…</option>
            {releases
              ?.filter((r) => r.status === 'PENDING')
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.inventoryLot.lotNumber} — {r.inventoryLot.item.sku}
                </option>
              ))}
          </select>
          <button type="button" className="btn primary" onClick={() => approve.mutate()} disabled={!approveId}>
            Approve
          </button>
        </div>
        <div className="form-row">
          <select value={rejectId} onChange={(e) => setRejectId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">Reject…</option>
            {releases
              ?.filter((r) => r.status === 'PENDING')
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.inventoryLot.lotNumber} — {r.inventoryLot.item.sku}
                </option>
              ))}
          </select>
          <button type="button" className="btn danger" onClick={() => reject.mutate()} disabled={!rejectId}>
            Reject
          </button>
        </div>
      </section>

      <h2>Batch releases</h2>
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Lot</th>
            <th>Item</th>
            <th>Status</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {releases?.map((r) => (
            <tr key={r.id}>
              <td>{r.id}</td>
              <td>{r.inventoryLot.lotNumber}</td>
              <td>{r.inventoryLot.item.sku}</td>
              <td>{r.status}</td>
              <td>{r.submittedBy.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
