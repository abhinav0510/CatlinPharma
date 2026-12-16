"use client";

import { useState } from 'react';
import ConsentCheckbox from '../../../components/site/ConsentCheckbox';
import { useSettings } from '../../../hooks/useSettings';
import { submitInquiry } from '../../../utils/api';

const inputCls = 'w-full px-4 py-3 bg-white border border-[#CBD5E1] focus:border-secondary rounded-xl text-sm outline-none';

const Field = ({ label, ...props }) => (
  <label className="block text-sm font-semibold text-[#334155]">
    {label}
    <input {...props} className={`${inputCls} mt-1.5 font-normal`} />
  </label>
);

export default function ReportSideEffect() {
  const { settings } = useSettings();
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setStatus('sending');
    setError('');
    const details = [
      `What happened: ${data.get('message')}`,
      `Started on: ${data.get('started') || 'not stated'}`,
      `Patient age / sex: ${data.get('patient') || 'not stated'}`,
      `Other medicines: ${data.get('other') || 'not stated'}`,
      `Reported by: ${data.get('reporter')}`,
    ].join('\n');
    const result = await submitInquiry({
      type: 'ADVERSE_EVENT',
      name: data.get('name'),
      email: data.get('email'),
      phone: data.get('phone'),
      subject: data.get('product'),
      additionalInfo: data.get('batch') ? `Batch no.: ${data.get('batch')}` : '',
      message: details,
      consent: data.get('consent') === 'on',
    });
    setStatus(result.ok ? 'done' : 'idle');
    if (!result.ok) setError(result.error);
  };

  return (
    <main className="max-w-3xl mx-auto px-6 pt-28 pb-14">
      <h1 className="text-3xl md:text-4xl font-extrabold text-[#0F172A] mb-4">Report a side effect</h1>
      <p className="text-sm text-[#475569] leading-relaxed mb-6">
        Tell us if you or a patient had an unwanted reaction to one of our medicines. Patients, carers, doctors and pharmacists can all report.
      </p>
      <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl p-5 text-sm leading-relaxed mb-8">
        <strong>If this is an emergency, do not use this form.</strong> Call 112 or go to the nearest hospital.
        {settings.contact_phone && <> You can also call us on <a className="underline font-semibold" href={`tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`}>{settings.contact_phone}</a>.</>}
      </div>

      {status === 'done' ? (
        <div role="status" className="bg-green-50 border border-green-200 text-green-800 rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-1">Report received</h2>
          <p className="text-sm">Thank you. Our team will contact you if more details are needed. Please ask your doctor before changing your treatment.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2E8F0] rounded-3xl p-6 md:p-8 space-y-5 shadow-xs">
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Medicine name *" name="product" required maxLength={200} />
            <Field label="Batch number (on the pack)" name="batch" maxLength={100} />
            <Field label="Patient age and sex" name="patient" maxLength={100} placeholder="e.g. 45, female" />
            <Field label="When did it start?" name="started" type="date" />
          </div>
          <label className="block text-sm font-semibold text-[#334155]">
            What happened? *
            <textarea name="message" required rows={5} maxLength={3000} className={`${inputCls} mt-1.5 font-normal`} />
          </label>
          <Field label="Other medicines taken at the time" name="other" maxLength={500} />
          <div className="grid md:grid-cols-2 gap-5">
            <Field label="Your name *" name="name" required maxLength={200} />
            <label className="block text-sm font-semibold text-[#334155]">
              You are *
              <select name="reporter" className={`${inputCls} mt-1.5 font-normal`}>
                <option>Patient</option><option>Family member or carer</option><option>Doctor</option><option>Pharmacist</option><option>Other</option>
              </select>
            </label>
            <Field label="E-mail *" name="email" type="email" required maxLength={200} />
            <Field label="Phone *" name="phone" type="tel" required maxLength={30} />
          </div>
          <ConsentCheckbox />
          {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
          <button disabled={status === 'sending'} className="bg-secondary hover:bg-secondary-dark disabled:opacity-50 text-white font-bold px-7 py-3 rounded-full text-sm">
            {status === 'sending' ? 'Sending...' : 'Send report'}
          </button>
        </form>
      )}
    </main>
  );
}
