'use client';

import { useState, type FormEvent } from 'react';
import { renderEmail, sender, settingsSchema, type Settings } from '@/lib/contact-mail/templates';
import { sample } from '@/lib/contact-mail/sample';

const field = 'mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-normal text-slate-900 focus:outline-primary';
export default function EmailEditor({ initial, configured }: { initial: Settings; configured: boolean }) {
  const [settings, setSettings] = useState(initial);
  const [audience, setAudience] = useState<'team' | 'customer'>('team');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const template = settings[audience];
  const preview = renderEmail(settings, audience, sample);

  function change(next: Settings) {
    setSettings(next);
    setMessage('Unsaved changes');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const parsed = settingsSchema.safeParse(settings);
    if (!parsed.success) {
      const key = parsed.error.issues[0].path[0];
      if (key === 'customer' || key === 'team') setAudience(key);
      setMessage('Check the recipient and fill in all fields for both emails.');
      return;
    }
    setSaving(true);
    setMessage('Saving…');
    try {
      const response = await fetch('/api/admin/emails', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(parsed.data),
      });
      if (!response.ok) throw new Error();
      setSettings((await response.json()).settings);
      setMessage('Saved for future enquiries.');
    } catch {
      setMessage('Could not save. Check your session and try again.');
    } finally {
      setSaving(false);
    }
  }

  return <form className="mx-auto max-w-6xl space-y-5 text-slate-900" onSubmit={save}>
    <h1 className="text-2xl font-bold">Contact emails</h1>
    <p className="text-sm text-slate-600">Both emails are sent from {sender} after an enquiry is saved.</p>
    {!configured && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-900">Sending is inactive. Set SMTP_PASS in Vercel and redeploy.</p>}
    <div className="grid gap-6 xl:grid-cols-2">
      <fieldset disabled={saving} className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold">
        <label className="block">Team inbox<input type="email" required maxLength={254} className={field} value={settings.recipient} onChange={e => change({...settings, recipient:e.target.value})}/></label>
        <p className="font-normal text-slate-600">Receives enquiries and customer replies. Reply to an internal notification to contact the visitor.</p>
        <div className="flex flex-wrap gap-2">{(['team','customer'] as const).map(key =>
          <button type="button" key={key} aria-pressed={key===audience} className={`rounded-full px-4 py-2 ${key===audience?'bg-primary text-white':'bg-slate-100'}`} onClick={()=>setAudience(key)}>{key==='team'?'Team notification':'Customer acknowledgement'}</button>
        )}</div>
        {(['subject','heading','body'] as const).map(key => {
          const props = {className:field, required:true, value:template[key],
            onChange:(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>)=>change({...settings,[audience]:{...template,[key]:e.target.value}})};
          return <label key={key} className="block">{{subject:'Subject',heading:'Heading',body:'Message'}[key]}
            {key==='body'?<textarea {...props} rows={8} maxLength={3000}/>:<input {...props} maxLength={150}/>}
          </label>;
        })}
        <p className="font-normal text-slate-600">{audience==='team'?'All enquiry fields are added automatically.':'Customer emails exclude private enquiry details.'}</p>
        <button className="rounded-xl bg-primary px-5 py-3 text-white disabled:opacity-60">Save both emails</button>
        <p role="status">{message}</p>
      </fieldset>
      <section className="min-w-0 space-y-3">
        <h2 className="font-semibold">Live preview · Sample enquiry</h2>
        <p className="break-words text-sm">{preview.subject}</p>
        <iframe sandbox="" title="Email preview" srcDoc={preview.html} className="h-[780px] w-full rounded-xl border border-slate-200"/>
      </section>
    </div>
  </form>;
}
