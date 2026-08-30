import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'SaasFit', description: 'Gestão simples para academias' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
