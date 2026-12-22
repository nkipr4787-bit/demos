<script lang="ts">
  import { onMount } from 'svelte';
  import { accept, matches, scoreText, type Match } from '$lib/match';
  import Alerts from '$lib/Alerts.svelte';
  import Checks from '$lib/Checks.svelte';
  import './style.css';

  let teams = $state<(typeof matches)[number]>(matches[0]);
  let match = $state<Match | null>(null);
  let pending = $state(true);
  let inspect = $state(false);
  let problem = $state(false);
  let restarting = $state(false);
  let enabledAt = $state<number | null>(null);
  let data = $derived(match?.data);
  let stats = $derived([
    { label: 'Possession', pair: data?.possession, unit: '%' },
    { label: 'Shots', pair: data?.shots, unit: '' },
    { label: 'On target', pair: data?.onTarget, unit: '' }
  ]);
  let phase = $derived(data?.final ? 'Full time' : data ? data.minute + ' min' : '');
  let status = $derived(!match ? (problem ? 'Update unavailable' : 'Loading match') :
    !match.confirmed ? 'Score yet to arrive' :
    match.data.score === null ? 'Delayed · Last score at ' + match.confirmed.minute + ' min' :
    match.goal && enabledAt !== null && enabledAt < match.data.sequence
      ? 'Goal for ' + teams[match.goal] + '!' : data?.final ? 'Final score' : 'Score confirmed');

  function url(sequence: number) {
    return './api/matches/' + teams.id + '/' + sequence + '.json';
  }

  async function load(restart = false) {
    pending = true;
    problem = false;
    restarting = restart;
    const previous = restart ? null : match;
    try {
      const response = await fetch(url((previous?.data.sequence ?? 0) + 1));
      if (!response.ok) throw new Error('Feed unavailable');
      match = accept(await response.json(), teams.id, previous);
      if (restart && enabledAt !== null) enabledAt = 0;
    } catch {
      problem = true;
    } finally {
      pending = false;
    }
  }

  function change(id: string) {
    const next = matches.find(m => m.id === id);
    if (next && next !== teams && !pending) {
      enabledAt = null;
      teams = next;
      match = null;
      load();
    }
  }

  onMount(() => { load(); });
</script>

<svelte:head>
  <title>Football match centre · Nathaniel Gaitho</title>
</svelte:head>

{#snippet shirt(away: boolean)}
  <svg class="shirt" viewBox="0 0 100 88" aria-hidden="true" fill={away ? '#fff' : '#0c63ef'}>
    <path d="M34 5Q50 15 66 5L82 11L99 33L82 46L76 39V84H24V39L18 46L1 33L18 11Z" />
    <path d="M34 5Q50 15 66 5Q62 22 50 22Q38 22 34 5Z" fill="#062851"/>
    {#if away}
      <path d="M24 47L76 12V26L24 61Z" fill="#0c63ef" />
    {:else}
      <path d="M50 24V84M32 16V84M68 16V84" stroke="#2e8dff" stroke-width="8"/>
    {/if}
    <path d="M4 30L20 42M96 30L80 42" stroke={away ? '#0c63ef' : '#fff'} stroke-width="5"/>
  </svg>
{/snippet}

<main>
  <div id="match">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <h1>Football match centre</h1>
      <div class="controls flex flex-wrap items-center gap-3">
        <select aria-label="Match" value={teams.id} disabled={pending} onchange={e => change(e.currentTarget.value)}>
          {#each matches as option}
            <option value={option.id}>{option.home} v {option.away}</option>
          {/each}
        </select>
        <button id="advance" class="primary" aria-disabled={pending}
          onclick={() => { if (!pending) load(problem ? restarting : data?.final); }}>
          {problem ? 'Retry update' : data?.final ? 'Replay match' : 'Next update'}
        </button>
      </div>
    </header>
    {#if problem}
      <p class="error" role="alert">I couldn’t verify the update. Try again.</p>
    {/if}
    <div id="score" role="status" aria-atomic="true">
      <span class="sr-only">{phase}.
        {#if match?.confirmed}
          {teams.home} {match.confirmed.score[0]}, {teams.away} {match.confirmed.score[1]}.
        {:else}
          {teams.home} versus {teams.away}.
        {/if}
        {status}
      </span>
      <div class="board" aria-hidden="true">
        <div class="team">{@render shirt(false)}{teams.home}</div>
        <div class="mid">
          <div>{phase}</div>
          <strong class={{ waiting: !match?.confirmed }}>{match ? scoreText(match) : '…'}</strong>
        </div>
        <div class="team">{@render shirt(true)}{teams.away}</div>
        <p>{status}</p>
      </div>
    </div>
    <div class="split">
      <section class="forecast" aria-label="Match figures">
        <div class="views">
          <div class={{ invisible: inspect }}>
            <h2 id="chances">{data?.final ? 'Match result' : 'Win chances'}</h2>
            <div class="odds flex justify-between gap-1">
              {#each [teams.home, 'Draw', teams.away] as name, i}
                <div>{name}<strong>{data ? data.chances[i] + '%' : '—'}</strong></div>
              {/each}
            </div>
            <div class="bar flex" aria-hidden="true">
              {#each data?.chances ?? [] as chance}
                <div style:width={chance + '%'}></div>
              {/each}
            </div>
            <table class="stats">
              <caption class="sr-only">Match statistics</caption>
              <thead class="sr-only"><tr><th>{teams.home}</th><th>Statistic</th><th>{teams.away}</th></tr></thead>
              <tbody>
                {#each stats as stat}
                  <tr>
                    <td>{stat.pair ? stat.pair[0] + stat.unit : '—'}</td>
                    <th scope="row">{stat.label}</th>
                    <td>{stat.pair ? stat.pair[1] + stat.unit : '—'}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          <pre id="record" class={{ invisible: !inspect }}>{#if data}GET {url(data.sequence).slice(2)}
{JSON.stringify(data, null, 1).replace(/\[([^\]]+)\]/g, (_, values) => '[' + values.trim().replace(/\s+/g, ' ') + ']')}{:else}No update received.{/if}</pre>
        </div>
        <button class="link" id="inspect" aria-controls="record" aria-expanded={inspect} onclick={() => inspect = !inspect}>
          {inspect ? 'Show match stats' : 'Inspect match feed'}
        </button>
      </section>
      {#key teams.id}
        <Alerts {match} bind:enabledAt />
      {/key}
    </div>
  </div>
  <Checks />
  <details class="method">
    <summary>How the checks and alerts work</summary>
    <p>Next update reads the next match record. If a score is missing, the board waits or keeps the last confirmed score with its match time.</p>
    <p>Version A asks for confirmation. Version B turns alerts on straight away. Started counts attempts and Enabled counts completed requests. Changing versions turns alerts off. Changing matches resets the counts.</p>
    <p>Alerts stay on this page. Each goal alert appears on the scoreboard until the next update.</p>
    <p>The accessibility checks look for named controls, a score announcement region and horizontal overflow. A screen reader and keyboard still need a manual check.</p>
    <p>Largest Contentful Paint (LCP) measures loading. Interaction to Next Paint (INP) measures response time. Cumulative Layout Shift (CLS) measures how much content moves unexpectedly. Readings depend on browser support and only cover this visit.</p>
  </details>
</main>
