"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_YEAR, SUPPORTED_YEARS, isValidUsername, normalizeUsername } from "@/lib/validate";

type AuthStatus = {
  enabled: boolean;
  signedIn: boolean;
  login: string | null;
};

const EXAMPLES = ["mutasim-rehman", "sindresorhus", "torvalds", "octocat"];

export function Landing() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [error, setError] = useState<string | null>(null);
  const [auth, setAuth] = useState<AuthStatus>({
    enabled: false,
    signedIn: false,
    login: null,
  });

  useEffect(() => {
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data: AuthStatus) => setAuth(data))
      .catch(() => setAuth({ enabled: false, signedIn: false, login: null }));
  }, []);

  const yearLabel = useMemo(() => String(year), [year]);

  function go(nextUser: string) {
    const clean = normalizeUsername(nextUser);
    if (!isValidUsername(clean)) {
      setError("Enter a valid GitHub username.");
      return;
    }
    setError(null);
    router.push(`/wrap/${encodeURIComponent(clean)}?year=${year}`);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    go(username);
  }

  return (
    <main className="story-shell relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute left-[-22%] top-[-4%] h-20 w-[52%] rotate-[-8deg] bg-acid sm:h-28" />
        <div className="absolute right-[-18%] top-[70%] h-14 w-[42%] rotate-[11deg] bg-vermilion sm:h-20" />
        <div className="absolute bottom-[-2%] right-[18%] h-10 w-[28%] bg-cobalt" />
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-6 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-acid">
            GitWrap / {yearLabel}
          </p>
          {auth.enabled ? (
            auth.signedIn ? (
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-bone/70">@{auth.login}</span>
                <a
                  href="/api/auth/logout"
                  className="border border-bone/30 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-bone"
                >
                  Sign out
                </a>
              </div>
            ) : (
              <a
                href="/api/auth/github?returnTo=/"
                className="border border-bone/30 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-bone"
              >
                Sign in with GitHub
              </a>
            )
          ) : null}
        </header>

        <section className="flex flex-1 flex-col justify-center py-10 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-16">
          <div>
            <p className="font-serif text-2xl italic text-paper sm:text-3xl">
              The year, wrapped in ink.
            </p>
            <h1 className="relative z-10 mt-3 font-display text-[clamp(3.25rem,15.5vw,7.5rem)] font-extrabold leading-[0.82] tracking-[-0.06em] text-bone lg:text-[clamp(6rem,9.4vw,8.5rem)]">
              GIT
              <span className="relative block text-acid">
                WRAP
                <span className="absolute -bottom-1 left-0 h-2 w-28 bg-acid sm:h-3 sm:w-40" />
              </span>
            </h1>
            <p className="relative z-10 mt-6 max-w-xl text-base leading-7 text-bone/75 sm:text-lg">
              Type any GitHub username. Get a full-screen {yearLabel} story built
              only from verified public data — contributions, streaks, languages,
              shipped repos, and a card worth posting.
            </p>
          </div>

          <form
            onSubmit={onSubmit}
            className="mt-10 border border-bone/15 bg-ink/80 p-5 backdrop-blur-sm sm:p-7 lg:mt-0"
          >
            <label htmlFor="github-username" className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
              GitHub username
            </label>
            <div className="mt-3 flex items-center border-b border-bone/30 pb-2">
              <span className="font-mono text-xl text-acid" aria-hidden>
                @
              </span>
              <input
                id="github-username"
                name="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="your-login"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                aria-describedby={error ? "wrap-error" : undefined}
                className="w-full bg-transparent px-2 font-display text-2xl text-bone outline-none placeholder:text-bone/25"
              />
            </div>

            <div className="mt-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted">
                Year
              </p>
              <div className="mt-3 flex gap-2">
                {SUPPORTED_YEARS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={year === option}
                    onClick={() => setYear(option)}
                    className={`min-w-16 border px-3 py-2 font-mono text-sm ${
                      year === option
                        ? "border-acid bg-acid text-ink"
                        : "border-bone/20 text-bone/80"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {error ? (
              <p id="wrap-error" role="alert" className="mt-4 font-mono text-sm text-vermilion">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="mt-7 w-full bg-acid px-4 py-3 font-display text-lg font-bold tracking-tight text-ink"
            >
              Unwrap {yearLabel}
            </button>

            {auth.enabled ? (
              <p className="mt-4 text-sm leading-6 text-bone/60">
                Optional:{" "}
                <a className="text-acid underline-offset-4 hover:underline" href="/api/auth/github?returnTo=/">
                  Sign in with GitHub to include private contributions
                </a>
                . Public wraps never require an account.
              </p>
            ) : (
              <p className="mt-4 text-sm leading-6 text-bone/55">
                No sign-in required. GitWrap reads public GitHub data only.
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  aria-label={`Unwrap ${example}`}
                  onClick={() => go(example)}
                  className="border border-bone/15 px-2.5 py-1 font-mono text-[11px] text-bone/70"
                >
                  @{example}
                </button>
              ))}
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
