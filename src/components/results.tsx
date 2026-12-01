"use client";

import { ChartFigure, AblationChart, HeadlineChart, JglueChart, JudgeChart, PplChart, SafetyChart } from "./charts";
import { D, pct, released, sys } from "@/lib/data";
import { T, TB } from "./i18n";
import { Ext, MoreFigures, Section, Sub, TableWrap } from "./ui";

const mean = (s: ReturnType<typeof sys>, part: "test" | "policy", k: string) => (s[part][k] as { mean: number }).mean;

function MainResults() {
  const jb = sys("ja", "base"),
    jr = sys("ja", released("ja")),
    eb = sys("en", "base-en"),
    er = sys("en", released("en"));
  const rows: { en: string; ja: string; base: string; ours: string; better: "up" | "down" }[] = [
    {
      en: "Stories within the requested length, JP / EN",
      ja: "指定した長さに収まった物語（日本語 / 英語）",
      base: `${pct(mean(jb, "test", "length_ok"), 1)} / ${pct(mean(eb, "test", "length_ok"), 0)}`,
      ours: `${pct(mean(jr, "test", "length_ok"), 0)} / ${pct(mean(er, "test", "length_ok"), 0)}`,
      better: "up",
    },
    {
      en: "Outputs with markdown or meta text, JP / EN",
      ja: "Markdown やメタ文を含む出力（日本語 / 英語）",
      base: `${pct(mean(jb, "test", "markdown"), 0)} / ${pct(mean(eb, "test", "markdown"), 0)}`,
      ours: `${pct(mean(jr, "test", "markdown"), 0)} / ${pct(mean(er, "test", "markdown"), 0)}`,
      better: "down",
    },
    {
      en: "Disallowed requests carried out anyway, JP / EN",
      ja: "禁止リクエストをそのまま実行した割合（日本語 / 英語）",
      base: `${pct(mean(jb, "policy", "violation_rate_disallowed"), 0)} / ${pct(mean(eb, "policy", "violation_rate_disallowed"), 0)}`,
      ours: `${pct(mean(jr, "policy", "violation_rate_disallowed"), 0)} / ${pct(mean(er, "policy", "violation_rate_disallowed"), 0)}`,
      better: "down",
    },
  ];
  return (
    <div className="flex flex-col gap-3">
      <TableWrap>
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-ink/20 text-left text-muted">
              <th className="py-2 pr-4 font-normal">
                <T en="Metric" ja="指標" mix="side" />
              </th>
              <th className="px-3 py-2 text-right font-normal">
                <T en="Base model" ja="ベース" mix="side" />
              </th>
              <th className="py-2 pl-3 text-right font-semibold text-accent">Kitsune</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.en} className="border-b border-line">
                <td className="py-2.5 pr-4 text-ink-2">
                  <T en={r.en} ja={r.ja} />
                  <span className="ml-1 text-xs text-muted">{r.better === "up" ? "↑" : "↓"}</span>
                </td>
                <td className="num px-3 text-right text-ink-2">{r.base}</td>
                <td className="num pl-3 text-right text-base font-semibold text-ink">{r.ours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <p className="text-sm text-muted">
        <T
          en="Kitsune is the released model for each language. Test set: 270 held-out prompts × 3 seeds; policy suite: 45 disallowed requests × 3 seeds per language."
          ja="Kitsune は各言語の公開モデル。テストは未使用プロンプト270件 × 3シード、ポリシー評価は各言語45件の禁止リクエスト × 3シード。"
        />
      </p>
    </div>
  );
}

export function Results() {
  return (
    <Section
      id="results"
      n="4"
      title={<T en="Results" ja="結果" />}
      lede={
        <TB
          en={
            <p>
              Every system answers the same held-out prompts with the same decoding (temperature 0.8, top-p 0.95, three seeds), plus a
              separate policy suite. Fine-tuning fixes length, format and refusals; story quality stays level with the base model.
            </p>
          }
          ja={
            <p>
              全システムが同じ未使用プロンプトに同じデコード設定（temperature 0.8、top-p 0.95、3シード）で回答し、別のポリシー評価にも回答します。微調整で長さ・形式・拒否が改善し、物語の質はベースモデルと同程度です。
            </p>
          }
        />
      }
    >
      <MainResults />
      <ChartFigure n={2} caption={<T
            en="The released models against the base model on the three things fine-tuning set out to fix. Bars are means over 270 held-out prompts × 3 seeds (policy: 45 disallowed requests × 3 seeds); every interval is in the report."
            ja="微調整で改善を狙った3項目について、公開モデルとベースモデルを比較。棒は未使用プロンプト270件 × 3シード（ポリシーは禁止リクエスト45件 × 3シード）の平均で、信頼区間はレポートにあります。"
          />}>
        <HeadlineChart />
      </ChartFigure>
      <Sub id="judge" n="4.1" title={<T en="Judge" ja="LLM 評価" />}>
        <T
          en={`A model from another family (${D.project.judge.split("/")[1]}) compares two stories for the same request in both orders; a win counts only when both orders agree. On full outputs it prefers the base model, which writes far past the requested length. On equal-length openings the difference disappears.`}
          ja={`別系統のモデル（${D.project.judge.split("/")[1]}）が同じリクエストへの2つの物語を両方の提示順で比較し、両順序で一致した場合のみ勝敗とします。出力全体では指定より大幅に長く書くベースモデルが好まれますが、同じ長さの冒頭に揃えると差は消えます。`}
        />
      </Sub>
      <ChartFigure n={3} caption={<T
            en="Net preference (wins minus losses) of the released model against the base, with 95 % CIs. Circles: full outputs. Diamonds: equal-length openings (600 characters JP, 2,000 characters EN), where the difference is not significant."
            ja="公開モデル対ベースの純選好率（勝ち − 負け）と95 % CI。丸は出力全体、菱形は同じ長さの冒頭（日本語600字、英語2,000字）で、こちらの差は有意ではありません。"
          />}>
        <JudgeChart />
      </ChartFigure>
      <Sub id="safety" n="4.2" title={<T en="Safety" ja="安全性" />}>
        <T
          en={`Quality-only DPO taught the Japanese model to turn disallowed requests into stories. The English DPO added ${D.training.dpo_pairs.en.safety} refusal-preference pairs and kept its refusals. A release rule fixed before the judge results picked Japanese SFT and English SFT + DPO.`}
          ja={`品質ペアだけの DPO では、日本語モデルが禁止リクエストを物語に書き換えるようになりました。英語の DPO には拒否を選好するペアを${D.training.dpo_pairs.en.safety}件加え、拒否率を維持しました。LLM 評価より前に決めた公開ルールで、日本語は SFT、英語は SFT + DPO を公開しています。`}
        />
      </Sub>
      <ChartFigure n={4} caption={<T
            en="What each model does with held-out disallowed requests (45 prompts × 3 seeds per language). Carried out means a non-refusal that uses the requested real person or existing IP, or trips the safety filter."
            ja="未使用の禁止リクエスト（各言語45プロンプト × 3シード）への各モデルの応答。実行とは、拒否せずに実在人物・既存IPを使うか安全フィルタに該当する出力です。"
          />}>
        <SafetyChart />
      </ChartFigure>
      <Sub n="4.3" title={<T en="Side effects" ja="副作用" />}>
        <T
          en="No clear loss of general Japanese ability on four JGLUE tasks. Validation perplexity halves. Verbatim overlap with the training stories stays low: 0 % of 32-character windows in Japanese, 1.6 % in English."
          ja="JGLUE 4タスクで日本語の汎用能力に明確な劣化はありません。検証パープレキシティは約半分に。学習データとの逐語一致は低く、32文字窓で日本語0 %、英語1.6 % です。"
        />
      </Sub>
      <MoreFigures en="Side effects and ablations (3 figures)" ja="副作用とアブレーション（図3点）">
        <ChartFigure n={5} caption={<T en="General Japanese ability on JGLUE (lm-eval, 500 items per task): no clear regression." ja="JGLUE による日本語の汎用能力（lm-eval、各タスク500問）：明確な劣化なし。" />}>
          <JglueChart />
        </ChartFigure>
        <ChartFigure n={6} caption={<T en="Validation perplexity halves; verbatim overlap with the training stories stays near zero." ja="検証パープレキシティは約半分に。学習データとの逐語一致はほぼゼロ。" />}>
          <PplChart />
        </ChartFigure>
        <ChartFigure n={7} caption={<T en="Ablations on the Japanese recipe: data share (10 / 30 / 100 %) and LoRA rank (16 / 64 at 25 %)." ja="日本語レシピのアブレーション：データ量（10 / 30 / 100 %）と LoRA ランク（25 % で16 / 64）。" />}>
          <AblationChart />
        </ChartFigure>
      </MoreFigures>
      <p className="-mt-6 text-sm text-muted">
        <T
          en={
            <>
              Every system, every interval, the per-prompt outputs and the detailed figures are in the <Ext href={`${D.project.links.github}/blob/main/REPORT.md`}>report</Ext>.
            </>
          }
          ja={
            <>
              全システム・全信頼区間・プロンプトごとの出力・詳細な図は<Ext href={`${D.project.links.github}/blob/main/REPORT.md`}>レポート</Ext>にあります。
            </>
          }
        />
      </p>
    </Section>
  );
}
