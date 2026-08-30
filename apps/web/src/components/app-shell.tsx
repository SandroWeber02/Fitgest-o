'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
const links = [['Dashboard','/dashboard'],['Alunos','/alunos'],['Funcionários','/funcionarios'],['Planos','/planos'],['Mensalidades','/mensalidades'],['Treinos','/treinos'],['Aulas','/aulas'],['Financeiro','/financeiro'],['Configurações','/configuracoes']];
export function AppShell({ children }: { children: React.ReactNode }) { const router = useRouter(); return <div className="shell"><aside className="sidebar"><div className="brand">Saas<span>Fit</span></div><nav className="nav">{links.map(([name, href]) => <Link href={href!} key={href}>{name}</Link>)}<a href="#" onClick={(e) => { e.preventDefault(); localStorage.removeItem('saasfit_access_token'); router.push('/login'); }}>Sair</a></nav></aside><main className="content">{children}</main></div>; }
