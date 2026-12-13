"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { LogoBadge, Wordmark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const EXAMPLE_SQL = `SELECT region, SUM(sales) AS revenue
FROM sales
GROUP BY region
ORDER BY revenue DESC;`;

const EXAMPLE_ROWS = [
  ["West", "4,454,703.30"],
  ["South", "4,421,345.97"],
  ["Central", "4,239,206.66"],
  ["East", "4,162,506.73"],
];

const GUARDS = [
  ["Write or DDL statement", "DROP TABLE sales", "rejected before it reaches Postgres"],
  ["Column that doesn't exist", "revenue by department", "says the field doesn't exist instead of guessing"],
  ["Vague question", "show me the best products", "asks a clarifying question first"],
  ["Huge result", "every order ever", "capped rows, 15s statement timeout"],
];

const DETAILS = [
  ["Follow-ups", "\"What about only 2025?\" reuses the last question's filters."],
  ["Charts", "Picked from the result's shape, and only from columns that came back."],
  ["History", "Every question, its SQL and its result are saved per user."],
  ["Dashboard", "KPIs and trends computed live from the same table."],
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const primaryHref = isAuthenticated ? "/app" : "/register";
  const primaryLabel = isAuthenticated ? "Open the app" : "Create an account";

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <LogoBadge size="sm" />
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <a href="https://github.com/CodeWithMunnaX/QueryMind-" className="px-3 py-1.5 text-muted-foreground hover:text-foreground">
              Source
            </a>
            {isAuthenticated ? (
              <Button asChild size="sm" variant="outline">
                <Link href="/app">Open app</Link>
              </Button>
            ) : (
              <>
                <Link href="/login" className="px-3 py-1.5 text-muted-foreground hover:text-foreground">
                  Log in
                </Link>
                <Button asChild size="sm">
                  <Link href="/register">Sign up</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6">
        {/* Hero: copy on the left, a real request/response on the right */}
        <section className="grid gap-12 py-16 md:grid-cols-[1fr_1.1fr] md:py-24">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Text-to-SQL for a sales database</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Ask the question.
              <br />
              Read the SQL.
              <br />
              Check the numbers.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
              QueryMind writes a query for your question, checks it is read-only and only touches real
              columns, runs it on Postgres and shows you the result, the chart and the exact SQL it used.
              Nothing is hidden behind a summary.
            </p>
            <div className="mt-8 flex items-center gap-4">
              <Button asChild>
                <Link href={primaryHref}>
                  {primaryLabel} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              {!isAuthenticated && (
                <Link href="/login" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  I already have one
                </Link>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-card text-sm">
            <div className="border-b border-border px-4 py-3">
              <span className="font-mono text-xs text-muted-foreground">you</span>
              <p className="mt-1">Which region brings in the most revenue?</p>
            </div>
            <div className="border-b border-border bg-muted/40 px-4 py-3">
              <span className="font-mono text-xs text-muted-foreground">generated sql · validated</span>
              <pre className="mt-1.5 overflow-x-auto font-mono text-[12.5px] leading-relaxed">{EXAMPLE_SQL}</pre>
            </div>
            <table className="w-full font-mono text-[12.5px]">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-4 py-2 font-normal">region</th>
                  <th className="px-4 py-2 text-right font-normal">revenue</th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLE_ROWS.map(([region, revenue]) => (
                  <tr key={region} className="border-b border-border last:border-0">
                    <td className="px-4 py-1.5">{region}</td>
                    <td className="px-4 py-1.5 text-right tabular-nums">{revenue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-border px-4 py-3 text-muted-foreground">
              West leads with $4.45M, just ahead of South. Top to bottom, the gap is about 7%.
            </p>
          </div>
        </section>

        {/* What the validator stops */}
        <section className="border-t border-border py-16">
          <div className="grid gap-10 md:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">What it refuses to do</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                The model only ever produces a string. Every string is parsed with SQLGlot and checked
                against the live schema before a read-only, time-limited transaction runs it.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Case</th>
                    <th className="py-2 pr-4 font-medium">Example</th>
                    <th className="py-2 font-medium">What happens</th>
                  </tr>
                </thead>
                <tbody>
                  {GUARDS.map(([kind, example, outcome]) => (
                    <tr key={kind} className="border-b border-border align-top">
                      <td className="py-3 pr-4 font-medium">{kind}</td>
                      <td className="py-3 pr-4 font-mono text-[12.5px] text-muted-foreground">{example}</td>
                      <td className="py-3">{outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* The rest, briefly */}
        <section className="border-t border-border py-16">
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {DETAILS.map(([term, detail]) => (
              <div key={term} className="border-l-2 border-foreground/80 pl-4">
                <dt className="font-medium">{term}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-6 py-6 text-xs text-muted-foreground">
          <span>Built by Munna Kumar · Next.js, FastAPI, PostgreSQL</span>
          <a href="https://codewithmunnax.com" className="hover:text-foreground">codewithmunnax.com</a>
        </div>
      </footer>
    </div>
  );
}
