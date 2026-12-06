import { Card, Icon, Link, LinkButton } from '@arkansds/react';
import { Camera, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { FAMILY_IDS, LAYOUT_IDS, STAGE_IDS } from '../../domain/catalog.ts';
import { INSTAGRAM_URL, ROUTES } from '../../app/routes.ts';
import { LayoutPlan } from './LayoutPlan.tsx';
import { BuildSequence } from './BuildSequence.tsx';
import { IsoView } from '../../studio/IsoView.tsx';
import { computeGeometry, createConfiguration } from '../../domain/config.ts';

const HERO_CONFIG = { ...createConfiguration({ family: 'signature' }), lengths: [168, 108], tone: 'medium' as const };
const HERO_GEOMETRY = computeGeometry(HERO_CONFIG);
import s from './HomePage.module.css';

export function HomePage() {
  const { t } = useI18n();
  const h = t.home;
  const ctas = (
    <div className={s.ctaRow}>
      <LinkButton size="lg" href={ROUTES.designer.path}>{t.cta.design}</LinkButton>
      <LinkButton size="lg" variant="secondary" href={ROUTES.book.path}>{t.cta.book}</LinkButton>
    </div>
  );

  return (
    <>
      <section className={s.hero} aria-labelledby="hero-title">
        <div className={s.heroText}>
          <p className={s.eyebrow}>{h.eyebrow}</p>
          <h1 id="hero-title" className={s.display}>
            {h.title.split(/(?<=\.)\s+/).map((line, i) => <span key={i} className={s.line} style={{ animationDelay: `${i * 90}ms` }}>{line}</span>)}
          </h1>
          <p className={s.lead}>{h.lead}</p>
          {ctas}
          <p className={s.note}>{h.noAccount}</p>
          <nav aria-label={h.quickStart} className={s.quick}>
            <p className={s.quickLabel}>{h.quickStart}</p>
            <ul className={s.chips}>
              {LAYOUT_IDS.map((id) => (
                <li key={id}><Link href={`${ROUTES.designer.path}?layout=${id}`} variant="standalone">{h.layouts[id].name}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
        <figure className={s.heroFigure}>
          <IsoView config={HERO_CONFIG} geometry={HERO_GEOMETRY} stage={4} label={h.heroFigure3d} />
          <figcaption className={s.caption}>{h.heroFigure3d}</figcaption>
        </figure>
      </section>

      <BuildSequence />

      <section className={s.section} aria-labelledby="stages-title">
        <header className={s.sectionHead}>
          <h2 id="stages-title" className={s.h2}>{h.stagesTitle}</h2>
          <p className={s.sectionLead}>{h.stagesLead}</p>
        </header>
        <ol className={s.grid3}>
          {STAGE_IDS.map((id, i) => (
            <li key={id} className={s.stage}>
              <span className={s.stageNum} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <Card title={h.stages[id].title} headingLevel={3} variant="raised">
                <span className={s.srOnly}>{h.stageLabel} {i + 1}. </span>
                {h.stages[id].body}
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${s.section} ${s.alt}`} aria-labelledby="layouts-title">
        <div className={s.sectionInner}>
          <header className={s.sectionHead}>
            <h2 id="layouts-title" className={s.h2}>{h.layoutsTitle}</h2>
            <p className={s.sectionLead}>{h.layoutsLead}</p>
          </header>
          <ul className={s.grid3}>
            {LAYOUT_IDS.map((id) => (
              <li key={id}>
                <Card title={h.layouts[id].name} footer={<Link href={`${ROUTES.designer.path}?layout=${id}`} variant="standalone">{h.layoutCta}<span className={s.srOnly}>: {h.layouts[id].name}</span></Link>}>
                  <div className={s.planWrap}><LayoutPlan layout={id} /></div>
                  <p className={s.cardBody}>{h.layouts[id].body}</p>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={s.section} aria-labelledby="families-title">
        <header className={s.sectionHead}>
          <h2 id="families-title" className={s.h2}>{h.familiesTitle}</h2>
          <p className={s.sectionLead}>{h.familiesLead}</p>
        </header>
        <ul className={s.grid3}>
          {FAMILY_IDS.map((id) => (
            <li key={id}>
              <Card title={h.families[id].name} variant="raised" footer={<Link href={`${ROUTES.designer.path}?family=${id}`} variant="standalone">{h.familyCta}<span className={s.srOnly}>: {h.families[id].name}</span></Link>}>
                <p className={s.cardBody}>{h.families[id].body}</p>
              </Card>
            </li>
          ))}
        </ul>
        <p className={s.note}>{h.pricingNote}</p>
      </section>

      <section className={`${s.section} ${s.alt}`} aria-labelledby="projects-title">
        <div className={`${s.sectionInner} ${s.split}`}>
          <div className={s.photoSlot} role="img" aria-label={h.photoPending}>
            <Icon icon={Camera} size="lg" />
            <span>{h.photoPending}</span>
          </div>
          <div className={s.stack}>
            <h2 id="projects-title" className={s.h2}>{h.projectsTitle}</h2>
            <p className={s.sectionLead}>{h.projectsBody}</p>
            <Link href={INSTAGRAM_URL} external variant="standalone">{h.projectsInstagram}</Link>
            <div className={s.trust}>
              <Icon icon={ShieldCheck} size="md" />
              <div>
                <h3 className={s.h3}>{h.trustTitle}</h3>
                <p className={s.cardBody}>{h.trustBody}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${s.section} ${s.closing}`} aria-labelledby="closing-title">
        <h2 id="closing-title" className={s.h2}>{h.closingTitle}</h2>
        <p className={s.sectionLead}>{h.closingBody}</p>
        {ctas}
      </section>
    </>
  );
}
