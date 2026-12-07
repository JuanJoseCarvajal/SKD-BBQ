import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useLocation } from 'react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { BuildStage } from '../domain/scene.ts';
import { Button, Dialog, Icon, InlineAlert, LinkButton, Stepper, ToastRegion, ToggleButtonGroup, showToast, type InlineAlertStatus } from '@arkansds/react';
import { computeGeometry, encodeConfiguration, RUN_ROLES, type Configuration } from '../domain/config.ts';
import { evaluate, type Finding, type Severity } from '../domain/rules.ts';
import { computeEstimate } from '../domain/estimate.ts';
import type { ModuleType } from '../domain/modules.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import type { Dictionary } from '../i18n/en.ts';
import { ROUTES } from '../app/routes.ts';
import { PlanView } from './PlanView.tsx';
import { ModelView } from './model/ModelView.tsx';
import { photoForLayout } from '../assets/projects/photos.ts';
import { IsoView } from './IsoView.tsx';
import { EstimateTable } from './Estimate.tsx';
import { CookingStep, DimensionsStep, FeaturesStep, LayoutStep, MaterialsStep, StepSection, stepInfo, type StepProps } from './Steps.tsx';
import { FirstVisitNote, InfoHeading, InfoTip } from '../layout/InfoTip.tsx';
import { initialConfiguration, saveDesign, useStudio } from './useStudio.ts';
import { formatLength, type Units } from './format.ts';
import s from './Studio.module.css';

const STEPS = ['layout', 'dimensions', 'cooking', 'features', 'materials', 'review'] as const;
type StepId = (typeof STEPS)[number];
const STEP_VIEWS: Record<Exclude<StepId, 'review'>, (p: StepProps) => ReactElement> = {
  layout: LayoutStep, dimensions: DimensionsStep, cooking: CookingStep, features: FeaturesStep, materials: MaterialsStep,
};
/** The 3D build follows the wizard: lines while sizing, equipment while choosing it, the render for finishes. */
const STEP_STAGE: Record<StepId, BuildStage> = {
  layout: 'footprint', dimensions: 'footprint', cooking: 'equipment', features: 'equipment', materials: 'finished', review: 'finished',
};
const SEVERITY_STATUS: Record<Severity, InlineAlertStatus> = { blocking: 'danger', warning: 'warning', improvement: 'info', 'pending-review': 'info' };

function findingText(f: Finding, c: Configuration, t: Dictionary, units: Units): string {
  const st = t.studio;
  const run = f.run != null ? st.runNames[RUN_ROLES[c.layout][f.run]] : '';
  const msg = st.findings[f.id] as (...a: string[]) => string;
  if (f.id === 'run-overflow') return msg(run, formatLength(Number(f.data?.over ?? 0), units));
  if (f.id === 'door-at-corner') return msg(run, st.modules[f.data?.module as ModuleType].toLowerCase());
  if (f.id === 'planning-widths') return msg(String(f.data?.count ?? 0));
  return msg(run);
}

export function StudioPage() {
  const { t } = useI18n();
  const st = t.studio;
  const location = useLocation();
  const [init] = useState(() => initialConfiguration(location.search));
  const studio = useStudio(init.config);
  const { config } = studio;
  const [step, setStep] = useState(0);
  const [units, setUnits] = useState<Units>('imperial');
  const [view, setView] = useState<'plan' | 'axo'>(() => {
    const v = new URLSearchParams(location.search).get('view');
    if (v === '3d') return 'axo';
    if (v === '2d') return 'plan';
    return window.matchMedia?.('(min-width: 1024px)').matches ? 'axo' : 'plan';
  });
  const [modelStage, setModelStage] = useState<BuildStage>(STEP_STAGE.layout);
  useEffect(() => setModelStage(STEP_STAGE[STEPS[step]]), [step]);
  const [estimateOpen, setEstimateOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const firstRender = useRef(true);

  const geometry = useMemo(() => computeGeometry(config), [config]);
  const { findings, status } = useMemo(() => evaluate(config, geometry), [config, geometry]);
  const estimate = useMemo(() => computeEstimate(config), [config]);
  const blockedRuns = findings.filter((f) => f.severity === 'blocking' && f.run != null).map((f) => f.run!);
  const shareUrl = `${window.location.origin}${ROUTES.designer.path}?c=${encodeConfiguration(config)}`;
  const bookHref = `${ROUTES.book.path}?c=${encodeConfiguration(config)}`;

  useEffect(() => {
    if (init.source === 'autosave') showToast({ title: st.toasts.restored, status: 'info' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    document.getElementById(`step-${STEPS[step]}`)?.focus();
  }, [step]);

  const share = async () => {
    try { window.history.replaceState(null, '', shareUrl); } catch { /* sandboxed preview */ }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast({ title: st.toasts.linkCopied, status: 'success' });
    } catch {
      showToast({ title: st.toasts.linkFailed, status: 'info' });
    }
  };
  const save = () => {
    if (saveDesign(config)) showToast({ title: st.toasts.saved, status: 'success' });
  };

  const id = STEPS[step];
  const View = id === 'review' ? null : STEP_VIEWS[id];
  const stepProps: StepProps = { config, update: studio.update, setLayout: studio.setLayout, units, setUnits };
  const statusAlert: InlineAlertStatus = status === 'blocked' ? 'danger' : status === 'needs-attention' ? 'warning' : 'info';
  const summary = `${st.estimate.summaryItems(estimate.lines.length)} · ${st.estimate.summaryPending}`;

  return (
    <div className={s.studio} style={{ ['--studio-n' as string]: STEPS.length, ['--studio-k' as string]: step }}>
      <header className={s.head}>
        <InfoHeading tip={
          <InfoTip label={st.info.label} title={st.title} closeLabel={st.estimate.close}>
            <p>{st.statusNote}</p><p>{st.info.saves}</p>
          </InfoTip>
        }>
          <h1 className={s.eyebrow}>{st.title}</h1>
        </InfoHeading>
        <div role="toolbar" aria-label={st.toolbar.label} className={s.toolbar}>
          <Button variant="secondary" size="sm" onClick={studio.undo} disabled={!studio.canUndo}>{st.toolbar.undo}</Button>
          <Button variant="secondary" size="sm" onClick={studio.redo} disabled={!studio.canRedo}>{st.toolbar.redo}</Button>
          <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>{st.toolbar.reset}</Button>
          <Button variant="secondary" size="sm" onClick={share}>{st.toolbar.share}</Button>
          <Button size="sm" onClick={save}>{st.toolbar.save}</Button>
        </div>
        <div className={s.firstNote}>
          <FirstVisitNote id="studio" title={st.info.firstTitle} dismissLabel={st.info.dismiss}>
            {st.statusNote} {st.info.saves}
          </FirstVisitNote>
        </div>
      </header>

      <div className={s.workspace}>
        <div className={s.panel}>
          <p className={s.big} aria-hidden="true">{String(step + 1).padStart(2, '0')}</p>
          <StepSection id={id} title={st.steps[id]} info={stepInfo(id, t) ? (
            <InfoTip label={st.info.step(st.steps[id])} title={st.steps[id]} closeLabel={st.estimate.close}>{stepInfo(id, t)}</InfoTip>
          ) : undefined}>
            {status !== 'pending-review' || id === 'review' ? <InlineAlert status={statusAlert}>{st.status[status]}</InlineAlert> : null}
            {View ? <View {...stepProps} /> : (
              <div className={s.stepBody}>
                <h3 className={s.subTitle}>{st.review.findingsTitle}</h3>
                <ul className={s.findings}>
                  {findings.map((f, i) => (
                    <li key={`${f.id}-${i}`}>
                      <InlineAlert status={SEVERITY_STATUS[f.severity]} title={st.severities[f.severity]}>{findingText(f, config, t, units)}</InlineAlert>
                    </li>
                  ))}
                </ul>
                <h3 className={s.subTitle}>{st.estimate.title}</h3>
                <EstimateTable estimate={estimate} />
                <h3 className={s.subTitle}>{st.review.nextTitle}</h3>
                <div className={s.actions}>
                  <LinkButton href={`${bookHref}&intent=proposal`}>{st.review.proposal}</LinkButton>
                  <LinkButton variant="secondary" href={bookHref}>{st.review.book}</LinkButton>
                  <Button variant="secondary" onClick={save}>{st.toolbar.save}</Button>
                </div>
              </div>
            )}
          </StepSection>
        </div>

        <div className={s.canvas}>
          <div className={s.viewBar}>
            <ToggleButtonGroup label={st.view.label} size="sm" value={[view]} disallowEmptySelection onChange={(v) => v[0] && setView(v[0] as 'plan' | 'axo')}
              items={[{ id: 'plan', label: st.view.plan }, { id: 'axo', label: st.view.axo }]} />
          </div>
          <div className={s.canvasBody}>
            {view === 'plan' ? <PlanView config={config} geometry={geometry} units={units} blockedRuns={blockedRuns} /> : (
              // WebGL model; the SVG axonometric is the fallback where WebGL is not available.
              <ModelView config={config} geometry={geometry} units={units} blockedRuns={blockedRuns} photo={photoForLayout(config.layout)} fill
                stage={modelStage} onStageChange={setModelStage} fallback={
                <figure className={s.axo}>
                  <IsoView config={config} geometry={geometry} stage={4}
                    label={st.view.axoLabel(geometry.runs.map((r) => `${st.runNames[r.role]} ${formatLength(r.length, units)}`).join(', '))} />
                  <figcaption className={s.note}>{st.view.axoNote}</figcaption>
                </figure>
              } />
            )}
          </div>
        </div>
      </div>

      <footer className={s.bottom}>
        <ol className={s.segments} aria-hidden="true">
          {STEPS.map((x, i) => <li key={x} className={i <= step ? s.segOn : ''}><span className={s.segBar} /></li>)}
        </ol>
        <div className={s.bottomRow}>
          <div className={s.stepper}>
            <Stepper label={st.stepsLabel} current={step} onStepSelect={setStep}
              steps={STEPS.map((x) => ({ id: x, label: st.steps[x] }))} />
          </div>
          <aside className={s.estimateBar} aria-label={st.estimate.title}>
            <div className={s.estimateText}>
              <p className={s.estimateTitle}>{st.estimate.preliminary}</p>
              <p className={s.note}>{summary}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEstimateOpen(true)}>{st.estimate.view}</Button>
            <p className={s.counter} aria-hidden="true">{t.home.build.counter(step + 1, STEPS.length)}</p>
            <div className={s.stepNav}>
              <Button variant="secondary" size="sm" aria-label={st.nav.back} disabled={step === 0} onClick={() => setStep(step - 1)}><Icon icon={ArrowLeft} size="sm" /></Button>
              {step < STEPS.length - 1 ? (
                <Button size="sm" onClick={() => setStep(step + 1)}>{st.steps[STEPS[step + 1]]} <Icon icon={ArrowRight} size="sm" /></Button>
              ) : null}
            </div>
          </aside>
        </div>
      </footer>

      <Dialog open={estimateOpen} onOpenChange={setEstimateOpen} title={st.estimate.preliminary} closeLabel={st.estimate.close}
        variant={window.matchMedia?.('(max-width: 767.98px)').matches ? 'sheet' : 'center'}>
        <EstimateTable estimate={estimate} />
      </Dialog>
      <Dialog open={resetOpen} onOpenChange={setResetOpen} title={st.reset.title} role="alertdialog" closeLabel={st.estimate.close}
        footer={<>
          <Button variant="secondary" onClick={() => setResetOpen(false)}>{st.reset.cancel}</Button>
          <Button onClick={() => { studio.reset(); setStep(0); setResetOpen(false); }}>{st.reset.confirm}</Button>
        </>}>
        <p className={s.note}>{st.reset.body}</p>
      </Dialog>
      <ToastRegion closeLabel={st.estimate.close} />
    </div>
  );
}
