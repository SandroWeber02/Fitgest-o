'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
type Row = Record<string, unknown>;
export function ResourcePage({ title, subtitle, endpoint, columns }: { title: string; subtitle: string; endpoint: string; columns: { key: string; label: string; render?: (row: Row) => React.ReactNode }[] }) {
  const [rows, setRows] = useState<Row[]>([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { api<Row[] | { data: Row[] }>(endpoint).then((value) => setRows(Array.isArray(value) ? value : value.data)).catch((e: Error) => setError(e.message)).finally(() => setLoading(false)); }, [endpoint]);
  return <><header className="topbar"><div><h1>{title}</h1><p className="subtitle">{subtitle}</p></div></header><section className="card panel">{loading ? <p>Carregando…</p> : error ? <p className="error">{error}</p> : rows.length === 0 ? <p className="subtitle">Nenhum registro encontrado.</p> : <div style={{overflowX:'auto'}}><table><thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={String(row.id ?? index)}>{columns.map((c) => <td key={c.key}>{c.render ? c.render(row) : String(row[c.key] ?? '—')}</td>)}</tr>)}</tbody></table></div>}</section></>;
}
