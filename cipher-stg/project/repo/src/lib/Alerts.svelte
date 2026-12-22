<script lang="ts">
  import { activate, newTrial, type Match, type Variant, type Trial } from './match';

  let { match, enabledAt = $bindable() }: { match: Match | null; enabledAt: number | null } = $props();
  const options = [
    { id: 'A', label: 'Confirm first' },
    { id: 'B', label: 'One tap' }
  ] as const;
  let version = $state<Variant>('A');
  let trials = $state<Record<Variant, Trial>>({ A: newTrial(), B: newTrial() });
  let stage = $derived(trials[version].stage);
  let action: HTMLButtonElement;

  function toggle() {
    trials[version] = activate(version, trials[version]);
    enabledAt = stage === 'on' && match ? match.data.sequence : null;
  }

  function select(next: Variant) {
    trials[version].stage = 'off';
    version = next;
    enabledAt = null;
  }

  function reset() {
    enabledAt = null;
    trials = { A: newTrial(), B: newTrial() };
  }
</script>

<section class="experiment" aria-labelledby="test-title">
  <div class="flex items-center justify-between gap-2">
    <h2 id="test-title">Goal alerts A/B test</h2>
    <button class="link" onclick={reset} aria-label="Reset test">Reset</button>
  </div>
  <fieldset class="flex flex-wrap gap-x-5">
    <legend class="sr-only">Alert settings</legend>
    {#each options as option}
      <label class="flex items-center gap-2 cursor-pointer">
        <input type="radio" name="variant" value={option.id} checked={version === option.id}
          onchange={() => select(option.id)}>
        {option.id} · {option.label}
      </label>
    {/each}
  </fieldset>
  <p id="notice" role="status" aria-atomic="true">
    {#if match?.data.final}
      Full time. Replay the match to try alerts again.
    {:else if stage === 'confirm'}
      Show goals on this match’s scoreboard?
    {:else if stage === 'on'}
      Alerts are on. Goals will appear on the scoreboard.
    {:else}
      Turn on alerts to see who scores next.
    {/if}
  </p>
  <div class="flex gap-2 items-center">
    <button id="alerts" class="primary" bind:this={action} aria-describedby="notice"
      disabled={!match || match.data.final} onclick={toggle}>
      {stage === 'confirm' ? 'Confirm alerts' : stage === 'on' ? 'Turn off alerts' : 'Turn on alerts'}
    </button>
    {#if stage === 'confirm' && !match?.data.final}
      <button onclick={() => { select(version); action.focus(); }}>Cancel</button>
    {/if}
  </div>
  <table>
    <caption class="sr-only">Goal alert attempts for this match in this tab</caption>
    <thead><tr><th>Version</th><th>Started</th><th>Enabled</th></tr></thead>
    <tbody>
      {#each options as opt}
        <tr><th scope="row">{opt.id} · {opt.label}</th><td>{trials[opt.id].starts}</td><td>{trials[opt.id].completions}</td></tr>
      {/each}
    </tbody>
  </table>
</section>
