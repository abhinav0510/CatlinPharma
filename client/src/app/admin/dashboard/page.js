"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiJson } from '../../../utils/api';
import { money } from '../../../utils/billing';
import Render from '../../../components/three/Render';
import { Card, Notice } from '../../../components/admin/ui';
import { startPage } from '../../../components/admin/roles';
import { TYPE_LABELS } from '../../../components/admin/inquiryLabels';

const OBJECTS = {
  'Sales today': 'carton', 'Money due': 'clipboard', 'Low stock': 'strip', 'Batches expired / within 90 days': 'drops',
  'Active products': 'tablets', Dealers: 'distribution', 'Unread inquiries': 'news', 'Open safety reports': 'research',
};

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiJson('/api/settings'), apiJson('/api/account')])
      .then(async ([c, me]) => {
        // Factory and field staff have their own start page
        const other = startPage(me, c);
        if (other) { router.replace(other); return; }
        setSettings(c);
        setStats(await apiJson('/api/dashboard/stats'));
      })
      .catch((e) => setError(e.message));
  }, [router]);

  if (error) return <Notice notice={{ ok: false, text: error }} />;
  if (!stats) return <p className="text-sm text-muted">Loading...</p>;

  const isAdmin = Array.isArray(stats.recentInquiries);
  const stock = settings.billing_enabled !== 'false' && stats.stock;
  const tiles = [
    ...(stock ? [
      ['Sales today', money(stock.salesToday), '/admin/billing'],
      ['Money due', money(stock.outstanding), '/admin/billing'],
      ['Low stock', stock.lowStock, '/admin/stock', stock.lowStock > 0],
      ['Batches expired / within 90 days', `${stock.expired} / ${stock.expiringSoon}`, '/admin/stock', stock.expired > 0],
    ] : []),
  ];
  // The billing counter has no access to the website pages
  if (!stats.stock || isAdmin) tiles.push(
    ['Active products', `${stats.activeProducts} of ${stats.totalProducts}`, '/admin/products'],
    ['Dealers', stats.dealers, '/admin/dealers'],
  );
  if (isAdmin) tiles.push(
    ['Unread inquiries', stats.pendingInquiries, '/admin/inquiries'],
    ['Open safety reports', stats.openSafetyReports, '/admin/inquiries', stats.openSafetyReports > 0],
  );
  const todo = isAdmin ? [
    [settings.site_name, 'Enter your company name, logo and colours', '/admin/settings'],
    [settings.contact_email && settings.contact_phone && settings.office_address, 'Add your contact e-mail, phone and address', '/admin/settings'],
    [settings.drug_license, 'Add your drug licence number', '/admin/settings'],
    [!stock || settings.company_gstin, 'Add your GSTIN (without it, invoices are issued without GST)', '/admin/settings'],
    [stats.activeProducts > 0, 'Publish your first product', '/admin/products'],
    [settings.privacy_policy, 'Review the draft privacy policy with your lawyer and save your own version', '/admin/settings'],
    [stats.backup, 'Set up the daily backup on the server (see README)', null],
    [!stats.backup || stats.backup.offsite, 'Backups are only on this server: copy them to another place too (OFFSITE_TYPE, see README)', null],
    [stats.emailAlertsConfigured, 'Set up e-mail alerts for new inquiries (SMTP settings on the server, see README)', null],
  ].filter(([done]) => !done) : [];

  return (
    <div className="space-y-10">
      {stats.backup?.old > 0 && <Notice notice={{ ok: false, text: `The last backup is from ${new Date(stats.backup.finishedAt).toLocaleDateString('en-IN')}. Have the server checked: the daily backup does not run.` }} />}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {tiles.map(([label, value, href, alert], i) => (
          <Link key={label} href={href} className={`pop rounded-full flex items-center gap-3 p-2 pr-6 ${i === 0 ? 'bg-secondary text-white' : 'bg-background'} ${alert ? 'outline-2 outline-red-600' : ''}`}>
            <span className="disc w-24 shrink-0 bg-white"><Render name={OBJECTS[label] || 'strip'} className="w-[88%]" /></span>
            <span className="min-w-0">
              <strong className={`title-sm block text-2xl ${alert && i ? 'text-red-700' : ''}`}>{value}</strong>
              <span className={`block mt-0.5 text-sm leading-tight ${i ? 'text-muted' : ''}`}>{label}</span>
            </span>
          </Link>
        ))}
      </div>

      {todo.length > 0 && (
        <Card title="Before you go live">
          <ul className="space-y-2 text-sm text-muted">
            {todo.map(([, text, href]) => (
              <li key={text} className="flex items-start gap-2">
                <span className="material-symbols-outlined text-base text-amber-600">radio_button_unchecked</span>
                {href ? <Link href={href} className="hover:underline">{text}</Link> : text}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {isAdmin && (
        <Card title="Latest inquiries">
          {stats.recentInquiries.length === 0 ? <p className="text-sm text-muted">No inquiries yet.</p> : (
            <ul className="divide-y divide-line">
              {stats.recentInquiries.map((i) => (
                <li key={i.id}>
                  <Link href={`/admin/inquiries?id=${i.id}`} className="py-3 flex flex-wrap justify-between gap-2 text-sm hover:text-secondary">
                    <span><strong>{i.name}</strong> - {i.subject || TYPE_LABELS[i.type]}</span>
                    <span className="text-muted">{TYPE_LABELS[i.type]}, {new Date(i.createdAt).toLocaleString()}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
