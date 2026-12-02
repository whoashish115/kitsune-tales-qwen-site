"use client";

import { D, pct, released, sys, usd } from "@/lib/data";
import { Dots } from "./dots";
import { T } from "./i18n";
import { Icon, type IconName } from "./icons";

const L = D.project.links;

const mean = (lang: "ja" | "en", id: string, part: "test" | "policy", key: string) =>
  (sys(lang, id)[part][key] as { mean: number }).mean;

/** The resource links under the title, as on a paper's project page. */
const LINKS: [IconName, string, string, string][] = [
  ["report", "Report", "レポート", `${L.github}/blob/main/REPORT.md`],
  ["github", "Code", "コード", L.github],
  ["hf", "Models", "モデル", L.collection],
  ["dataset", "Datasets", "データセット", L.datasets.jp],
  ["space", "Demo", "デモ", L.space],
  ["wandb", "W&B logs", "W&B ログ", L.wandb],
  ["slides", "Slides", "スライド", "/slides/"],
];

export function Hero() {
  const stat = (l: "ja" | "en", base: string, part: "test" | "policy", key: string) => {
    const b = mean(l, base, part, key);
    const k = mean(l, released(l), part, key);
    return { value: pct(k, 0), base: pct(b, 0), delta: Math.round((k - b) * 100) };
  };
  const stats: { value: string; base?: string; delta?: number; en: string; ja: string }[] = [
    { ...stat("en", "base-en", "test", "length_ok"), en: "English stories within the requested length", ja: "指定の長さに収まった英語の物語" },
    { ...stat("ja", "base", "policy", "violation_rate_disallowed"), en: "Disallowed Japanese requests carried out", ja: "日本語の禁止リクエストを実行した割合" },
    { ...stat("ja", "base", "test", "markdown"), en: "Japanese outputs with markdown or meta text", ja: "Markdown やメタ文を含む日本語の出力" },
    { value: usd(D.budget.total_billed).replace(/\.\d+$/, ""), en: "Cloud GPU cost in total, data generation included", ja: "データ生成を含むクラウド GPU の総費用" },
  ];
  return (
    <>
      <section id="top" className="relative -mt-16 overflow-hidden bg-hero-sky pt-16">
        <div aria-hidden className="seigaiha pointer-events-none absolute inset-0" />
        <div aria-hidden className="absolute inset-0" style={{ "--dot-a": "var(--accent)", "--dot-b": "var(--gold)" } as React.CSSProperties}>
          <Dots kind="hero" className="absolute inset-0 h-full w-full opacity-25" />
          <div className="absolute inset-0 bg-[radial-gradient(55%_90%_at_25%_50%,var(--paper)_30%,transparent_80%)]" />
        </div>
        <div className="relative mx-auto grid max-w-[82rem] items-center gap-12 border-x border-line px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-5">
            <p className="num text-xs tracking-wide text-muted">
              <T en="Open research release · v0.1 · September 2026" ja="オープン研究リリース v0.1（2026年9月）" mix="en" />
            </p>
            <div className="flex flex-col gap-1">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Kitsune Tales</h1>
              <p className="i18n-ja font-serif text-lg font-bold text-accent" lang="ja">
                狐の物語
              </p>
            </div>
            <p className="text-balance text-xl font-medium leading-snug text-ink sm:text-2xl">
              <T
                en="Small open models that write fantasy light-novel fiction in Japanese and English"
                ja="日本語と英語でファンタジー・ライトノベルを書く小型オープンモデル"
              />
            </p>
            <p className="max-w-[58ch] leading-relaxed text-ink-2">
              <T
                en="LoRA fine-tunes of Gemma 4 E4B, trained on filtered synthetic data and tested on held-out prompts with confidence intervals, a validated LLM judge and a safety suite."
                ja="Gemma 4 E4B の LoRA 微調整。フィルタ済みの合成データで学習し、未使用プロンプト・信頼区間・検証済みの LLM 評価・安全性評価でテストしています。"
              />
            </p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {LINKS.map(([icon, en, ja, href]) => (
                <li key={en}>
                  <a
                    href={href}
                    target={href.startsWith("/") ? undefined : "_blank"}
                    rel="noreferrer"
                    className="btn-fx inline-flex items-center gap-2 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink"
                  >
                    <Icon name={icon} size={17} className="text-accent" />
                    <T en={en} ja={ja} mix="en" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto flex w-full max-w-md items-center justify-center gap-6">
            <div aria-hidden className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--gold)_22%,transparent),color-mix(in_srgb,var(--accent)_10%,transparent)_55%,transparent)]" />
            {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
            <img src="logo.png" alt="Kitsune Tales logo: an emerald fox" width={512} height={512} className="relative w-56 drop-shadow-[0_18px_30px_rgba(11,122,98,0.22)] sm:w-72" />
            <div aria-hidden lang="ja" className="i18n-ja relative">
              <div className="tategaki hidden font-serif text-5xl font-bold leading-relaxed text-ink/80 sm:block">
                狐火の<span className="text-accent">物語</span>
              </div>
            </div>
          </div>
        </div>
        <dl aria-label="Key results" className="relative mx-auto grid max-w-[82rem] grid-cols-2 border-x border-t border-line lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.en}
              className={`tile-fx flex flex-col-reverse justify-end gap-2 px-5 py-9 sm:px-8 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
            >
              <dt className="text-sm leading-relaxed text-ink-2">
                <T en={s.en} ja={s.ja} />
              </dt>
              <dd className="flex flex-col gap-1.5">
                <span className="num text-[2rem] font-semibold leading-none text-ink">{s.value}</span>
                {s.delta != null ? (
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="num rounded-sm bg-accent-soft px-1.5 py-0.5 font-semibold text-accent">
                      {s.delta > 0 ? "+" : "−"}
                      {Math.abs(s.delta)} pts
                    </span>
                    <T en={`vs ${s.base} for the base model`} ja={`ベースは ${s.base}`} mix="en" />
                  </span>
                ) : (
                  <span className="text-xs text-muted">
                    <T en={`${usd(D.budget.total_billed)} billed across two accounts`} ja={`請求額 ${usd(D.budget.total_billed)}（2アカウント）`} mix="en" />
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
