import Link from "next/link";
import { Code } from "@repo/ui/code";

import { siteConfig } from "@/config/site";

import styles from "./home-page.module.css";

export function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>{siteConfig.eyebrow}</p>
        <div className={styles.heroBody}>
          <div className={styles.heroCopy}>
            <h1 className={styles.title}>{siteConfig.title}</h1>
            <p className={styles.description}>{siteConfig.description}</p>
          </div>

          <div className={styles.actionPanel}>
            <div className={styles.actions}>
              {siteConfig.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={
                    link.variant === "primary"
                      ? styles.primaryAction
                      : styles.secondaryAction
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <p className={styles.actionHint}>
              Semua section di halaman ini dibangun dari model data yang sama
              dengan package arsitektur, jadi konten tidak drift dari source of
              truth.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.metrics} aria-label="Knowledge metrics">
        {siteConfig.metrics.map((metric) => (
          <article key={metric.label} className={styles.metricCard}>
            <span className={styles.metricValue}>{metric.value}</span>
            <span className={styles.metricLabel}>{metric.label}</span>
          </article>
        ))}
      </section>

      {siteConfig.sections.map((section) => (
        <section key={section.id} className={styles.section} id={section.id}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>{section.eyebrow}</p>
            <h2 className={styles.sectionTitle}>{section.title}</h2>
            <p className={styles.sectionDescription}>{section.description}</p>
          </div>

          <div className={styles.cardGrid}>
            {section.cards.map((card) => (
              <article
                key={`${section.id}-${card.title}`}
                className={styles.infoCard}
              >
                <h3 className={styles.cardTitle}>{card.title}</h3>
                {card.code ? (
                  <Code className={styles.cardCode}>{card.code}</Code>
                ) : null}
                <p className={styles.cardDescription}>{card.description}</p>
                {card.meta ? (
                  <p className={styles.cardMeta}>{card.meta}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
