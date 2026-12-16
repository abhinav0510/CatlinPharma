"use client";

import { useState } from 'react';
import Link from 'next/link';
import { apiJson } from '../../utils/api';
import { useApi } from './kit';

/** Messages for the signed-in person. */
export default function Bell() {
  const [list, reload] = useApi('/api/notifications');
  const [open, setOpen] = useState(false);
  const unread = list?.filter((n) => !n.readAt).length || 0;
  const toggle = () => {
    setOpen(!open);
    if (!open && unread) apiJson('/api/notifications/read', { method: 'POST' }).catch(() => {});
    if (open) reload();
  };
  return (
    <div className="relative">
      <button onClick={toggle} aria-expanded={open} aria-label={`Messages, ${unread} unread`} className="relative p-2 text-primary rounded-full hover:bg-[#FAFBFD]">
        <span className="material-symbols-outlined">notifications</span>
        {unread > 0 && <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] leading-4 text-center">{unread}</span>}
      </button>
      {open && (
        <ul className="absolute right-0 mt-2 w-80 max-w-[85vw] max-h-96 overflow-y-auto bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-50 text-sm">
          {!list?.length && <li className="p-4 text-[#64748B]">No messages.</li>}
          {list?.map((n) => (
            <li key={n.id} className="border-b border-[#E2E8F0] last:border-0"><Link href={n.link} onClick={() => { setOpen(false); reload(); }} className={`block p-3 hover:bg-[#FAFBFD] ${n.readAt ? '' : 'font-semibold'}`}>{n.message}<span className="block text-xs font-normal text-[#64748B]">{new Date(n.createdAt).toLocaleString('en-IN')}</span></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
