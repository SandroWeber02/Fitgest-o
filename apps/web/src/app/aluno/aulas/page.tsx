'use client';
import {ResourcePage} from '@/components/resource-page';export default function Page(){return <ResourcePage title="Calendário de aulas" subtitle="Confira as atividades disponíveis." endpoint="/meu/aulas" columns={[{key:'nome',label:'Aula'},{key:'professor',label:'Professor',render:r=>String((r.professor as {nome:string}|null)?.nome??'—')},{key:'capacidade',label:'Capacidade'}]}/>}
