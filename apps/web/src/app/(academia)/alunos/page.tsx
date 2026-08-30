'use client';
import Link from 'next/link';
import { ResourcePage } from '@/components/resource-page';
export default function Page() { return <><div style={{float:'right'}}><Link className="button" href="/alunos/novo">Novo aluno</Link></div><ResourcePage title="Alunos" subtitle="Cadastros e situação dos alunos." endpoint="/alunos" columns={[{key:'nome',label:'Nome'},{key:'telefone',label:'Telefone'},{key:'email',label:'E-mail'},{key:'status',label:'Status',render:(r)=><span className="badge">{String(r.status)}</span>}]}/></>; }
