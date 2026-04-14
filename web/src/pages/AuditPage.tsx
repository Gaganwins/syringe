import { useQuery } from '@tanstack/react-query';
import client from '../api/client';

type Log = {
  id: number;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  user: { email: string } | null;
  metadata: Record<string, unknown> | null;
};

export function AuditPage() {
  const { data, error } = useQuery({
    queryKey: ['audit'],
    queryFn: async () => {
      const { data: rows } = await client.get<Log[]>('/audit-logs');
      return rows;
    },
  });

  if (error) {
    return <p className="error">You may not have access to audit logs.</p>;
  }

  return (
    <div>
      <h1>Audit log</h1>
      <table className="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>User</th>
            <th>Action</th>
            <th>Entity</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {data?.map((a) => (
            <tr key={a.id}>
              <td>{new Date(a.createdAt).toLocaleString()}</td>
              <td>{a.user?.email ?? '—'}</td>
              <td>{a.action}</td>
              <td>
                {a.entityType} {a.entityId}
              </td>
              <td>
                <code>{a.metadata ? JSON.stringify(a.metadata) : '—'}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
