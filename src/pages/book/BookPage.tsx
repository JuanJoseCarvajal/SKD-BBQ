import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ArrowLeft, ArrowRight, Send } from 'lucide-react';
import {
  Button, Dialog, Icon, InlineAlert, Link, LinkButton, RadioGroup, Stepper, TextArea, TextInput, ToggleButtonGroup,
} from '@arkansds/react';
import { decodeConfiguration, encodeConfiguration, type Configuration } from '../../domain/config.ts';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { ROUTES } from '../../app/routes.ts';
import { LayoutPlan } from '../home/LayoutPlan.tsx';
import { photoById } from '../../assets/projects/photos.ts';
import { FirstVisitNote, InfoHeading, InfoTip } from '../../layout/InfoTip.tsx';
import st from '../../studio/Studio.module.css';
import s from './Book.module.css';

/*
 * Book a Site Visit (spec §08, roadmap phase 3), in the same full-screen frame as the studio: title row, the step on
 * the left (big number, step name with its info icon, fields), a real SKD photo and the linked design on the right,
 * and the segmented progress with the stepper and back/next at the bottom. There is no backend yet: "Send request"
 * saves the request on this device and says plainly that nothing was sent.
 */
const STEPS = ['project', 'place', 'utilities', 'plans', 'visit', 'contact'] as const;
type StepId = (typeof STEPS)[number];
type Answer = 'yes' | 'no' | 'not-sure';

interface Request {
  property: string; space: string; zip: string; size: string;
  gas: Answer; power: Answer; water: Answer;
  timing: string; budget: string; notes: string;
  days: string[]; time: string;
  name: string; email: string; phone: string; method: string;
}
const EMPTY: Request = {
  property: 'house', space: 'patio', zip: '', size: '', gas: 'not-sure', power: 'not-sure', water: 'not-sure',
  timing: 'exploring', budget: '', notes: '', days: [], time: 'morning', name: '', email: '', phone: '', method: 'email',
};
const STORAGE_KEY = 'skd.bookRequest';

function loadRequest(): Request {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }; } catch { return EMPTY; }
}

type Errors = Partial<Record<'zip' | 'name' | 'email' | 'phone', string>>;
const STEP_OF: Record<keyof Errors, StepId> = { zip: 'place', name: 'contact', email: 'contact', phone: 'contact' };

export function BookPage() {
  const { t } = useI18n();
  const b = t.book;
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const proposal = params.get('intent') === 'proposal';
  const config: Configuration | null = useMemo(() => {
    const c = params.get('c');
    return c ? decodeConfiguration(c) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);
  const [step, setStep] = useState(0);
  const [req, setReq] = useState<Request>(loadRequest);
  const [errors, setErrors] = useState<Errors>({});
  const [sentOpen, setSentOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const set = <K extends keyof Request>(k: K, v: Request[K]) => setReq((r) => ({ ...r, [k]: v }));
  const go = (i: number) => { setStep(i); requestAnimationFrame(() => document.getElementById(`book-${STEPS[i]}`)?.focus()); };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!/^\d{5}$/.test(req.zip.trim())) e.zip = b.place.zipError;
    if (!req.name.trim()) e.name = b.contact.required;
    if (!req.email.trim() && !req.phone.trim()) e.email = b.contact.reachError;
    else if (req.email.trim() && !/^\S+@\S+\.\S+$/.test(req.email.trim())) e.email = b.contact.emailError;
    return e;
  };
  const send = () => {
    const e = validate();
    setErrors(e);
    const first = (Object.keys(e) as (keyof Errors)[])[0];
    if (first) { go(STEPS.indexOf(STEP_OF[first])); return; }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(req));
      localStorage.setItem(`${STORAGE_KEY}.design`, config ? encodeConfiguration(config) : '');
    } catch { /* best effort */ }
    setSentOpen(true);
  };

  const id = STEPS[step];
  const title = proposal ? b.proposalTitle : b.title;
  const designHref = config ? `${ROUTES.designer.path}?c=${encodeConfiguration(config)}` : ROUTES.designer.path;
  const photo = photoById('pergola-canal');
  const answers = (['yes', 'no', 'not-sure'] as const).map((a) => ({ value: a, label: b.utilities.answers[a] }));

  const fields: Record<StepId, ReactNode> = {
    project: (<>
      <RadioGroup label={b.project.property} orientation="horizontal" value={req.property} onChange={(v) => set('property', v)}
        options={(['house', 'townhome', 'condo', 'commercial'] as const).map((x) => ({ value: x, label: b.project.properties[x] }))} />
      <RadioGroup label={b.project.space} orientation="horizontal" value={req.space} onChange={(v) => set('space', v)}
        options={(['patio', 'pool-deck', 'lawn', 'rooftop', 'other'] as const).map((x) => ({ value: x, label: b.project.spaces[x] }))} />
    </>),
    place: (<>
      <TextInput label={b.place.zip} required value={req.zip} error={errors.zip} onChange={(v) => set('zip', v.replace(/\D/g, '').slice(0, 5))} />
      {config ? null : <TextInput label={b.place.size} hint={b.place.sizeExample} value={req.size} onChange={(v) => set('size', v)} />}
    </>),
    utilities: (<>
      <RadioGroup label={b.utilities.gas} orientation="horizontal" value={req.gas} onChange={(v) => set('gas', v as Answer)} options={answers} />
      <RadioGroup label={b.utilities.power} orientation="horizontal" value={req.power} onChange={(v) => set('power', v as Answer)} options={answers} />
      <RadioGroup label={b.utilities.water} orientation="horizontal" value={req.water} onChange={(v) => set('water', v as Answer)} options={answers} />
    </>),
    plans: (<>
      <RadioGroup label={b.plans.timing} orientation="horizontal" value={req.timing} onChange={(v) => set('timing', v)}
        options={(['asap', '1-3', '3-6', 'exploring'] as const).map((x) => ({ value: x, label: b.plans.timings[x] }))} />
      <TextInput label={b.plans.budget} value={req.budget} onChange={(v) => set('budget', v)} />
      <TextArea label={b.plans.notes} rows={3} value={req.notes} onChange={(v) => set('notes', v)} />
    </>),
    visit: (<>
      <p className={st.legend} aria-hidden="true">{b.visit.days}</p>
      <ToggleButtonGroup label={b.visit.days} selectionMode="multiple" value={req.days} onChange={(v) => set('days', v)}
        items={(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const).map((x) => ({ id: x, label: b.visit.dayNames[x] }))} />
      <RadioGroup label={b.visit.time} orientation="horizontal" value={req.time} onChange={(v) => set('time', v)}
        options={(['morning', 'midday', 'afternoon'] as const).map((x) => ({ value: x, label: b.visit.times[x] }))} />
    </>),
    contact: (<>
      <TextInput label={b.contact.name} required value={req.name} error={errors.name} onChange={(v) => set('name', v)} />
      <div className={s.pair}>
        <TextInput label={b.contact.email} type="email" value={req.email} error={errors.email} onChange={(v) => set('email', v)} />
        <TextInput label={b.contact.phone} type="tel" value={req.phone} error={errors.phone} onChange={(v) => set('phone', v)} />
      </div>
      <RadioGroup label={b.contact.method} orientation="horizontal" value={req.method} onChange={(v) => set('method', v)}
        options={(['email', 'phone', 'text'] as const).map((x) => ({ value: x, label: b.contact.methods[x] }))} />
    </>),
  };

  return (
    <div className={st.studio} style={{ ['--studio-n' as string]: STEPS.length, ['--studio-k' as string]: step }}>
      <header className={st.head}>
        <InfoHeading tip={
          <InfoTip label={b.info.label} title={title} closeLabel={b.close}><p>{b.info.body}</p><p>{b.info.coverage}</p></InfoTip>
        }>
          <h1 className={st.eyebrow}>{title}</h1>
        </InfoHeading>
        <div className={st.firstNote}>
          <FirstVisitNote id="book" title={t.studio.info.firstTitle} dismissLabel={t.studio.info.dismiss}>
            {b.info.body} {b.info.coverage}
          </FirstVisitNote>
        </div>
      </header>

      <div className={st.workspace}>
        <div className={st.panel}>
          <p className={st.big} aria-hidden="true">{String(step + 1).padStart(2, '0')}</p>
          <section aria-labelledby={`book-${id}`} className={st.step}>
            <InfoHeading tip={<InfoTip label={b.about(b.steps[id])} title={b.steps[id]} closeLabel={b.close}><p>{b.stepInfo[id]}</p></InfoTip>}>
              <h2 id={`book-${id}`} ref={titleRef} className={st.stepTitle} tabIndex={-1}>{b.steps[id]}</h2>
            </InfoHeading>
            <div className={st.stepBody}>{fields[id]}</div>
          </section>
        </div>

        <div className={s.media}>
          {photo ? (
            <img className={s.cover} src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1024px) 55vw, 100vw"
              width={photo.width} height={photo.height} alt={photo.alt.en} />
          ) : null}
          <aside className={s.design} aria-label={b.project.design}>
            {config ? <span className={s.plan}><LayoutPlan layout={config.layout} /></span> : null}
            <div className={s.designText}>
              <p className={s.designTitle}>{b.project.design}</p>
              <p className={st.note}>{config
                ? b.project.designSummary(t.home.layouts[config.layout].name, config.modules.length)
                : b.project.noDesign}</p>
            </div>
            <Link href={designHref} variant="standalone">{config ? b.project.editDesign : b.project.startDesign}</Link>
          </aside>
          <p className={s.badge}>{b.photoNote}</p>
        </div>
      </div>

      <footer className={st.bottom}>
        <ol className={st.segments} aria-hidden="true">
          {STEPS.map((x, i) => <li key={x} className={i <= step ? st.segOn : ''}><span className={st.segBar} /></li>)}
        </ol>
        <div className={st.bottomRow}>
          <div className={st.stepper}>
            <Stepper label={b.stepsLabel} current={step} onStepSelect={go} steps={STEPS.map((x) => ({ id: x, label: b.steps[x] }))} />
          </div>
          <div className={st.estimateBar}>
            {Object.keys(errors).length ? <span className={s.errors}><InlineAlert status="danger">{b.fixErrors}</InlineAlert></span> : null}
            <p className={st.counter} aria-hidden="true">{t.home.build.counter(step + 1, STEPS.length)}</p>
            <div className={st.stepNav}>
              <Button variant="secondary" size="sm" aria-label={b.nav.back} disabled={step === 0} onClick={() => go(step - 1)}><Icon icon={ArrowLeft} size="sm" /></Button>
              {step < STEPS.length - 1
                ? <Button size="sm" onClick={() => go(step + 1)}>{b.steps[STEPS[step + 1]]} <Icon icon={ArrowRight} size="sm" /></Button>
                : <Button size="sm" onClick={send}>{b.nav.send} <Icon icon={Send} size="sm" /></Button>}
            </div>
          </div>
        </div>
      </footer>

      <Dialog open={sentOpen} onOpenChange={setSentOpen} title={b.sent.title} closeLabel={b.sent.close}
        footer={<>
          <LinkButton variant="secondary" href={designHref}>{config ? b.project.editDesign : b.project.startDesign}</LinkButton>
          <Button onClick={() => setSentOpen(false)}>{b.sent.close}</Button>
        </>}>
        <p className={st.note}>{b.sent.body}</p>
      </Dialog>
    </div>
  );
}
