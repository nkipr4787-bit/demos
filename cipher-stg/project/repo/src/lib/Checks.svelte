<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { onLCP, onINP, onCLS, type Metric } from 'web-vitals';

  const metrics = [
    { id: 'LCP', title: 'Largest Contentful Paint', target: '2.5 s', api: 'largest-contentful-paint' },
    { id: 'INP', title: 'Interaction to Next Paint', target: '200 ms', api: 'event' },
    { id: 'CLS', title: 'Cumulative Layout Shift', target: '0.1', api: 'layout-shift' }
  ] as const;
  type Reading = Pick<Metric, 'name' | 'value' | 'rating'>;
  let measurements = $state<Partial<Record<Metric['name'], Reading>>>({});
  const readings = $derived(metrics.map(m => ({ ...m, result: measurements[m.id] })));
  let supported = $state<readonly string[]>([]);
  let tests = $state<{label: string; pass: boolean}[]>([]);
  let report = $state('');
  let embedded = $state(false);

  function record({ name, value, rating }: Metric) {
    measurements[name] = { name, value, rating };
  }

  function format(metric: Reading) {
    if (metric.name === 'CLS') return metric.value.toFixed(3);
    if (metric.name === 'LCP') return (metric.value / 1000).toFixed(2) + ' s';
    return Math.round(metric.value) + ' ms';
  }

  function check(announce = false) {
    const controls = Array.from(document.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLInputElement>('main button, main select, main input'));
    const labelled = controls.every(el =>
      el.getAttribute('aria-label')?.trim() || el.labels?.[0]?.textContent?.trim() ||
      (el instanceof HTMLButtonElement && el.textContent?.trim()));
    const score = document.querySelector('#score');
    tests = [
      { label: 'Controls have names', pass: controls.length > 0 && labelled },
      { label: 'Score has a live region', pass: score?.getAttribute('role') === 'status' && score.getAttribute('aria-atomic') === 'true' },
      { label: 'Page fits the screen', pass: document.documentElement.scrollWidth <= window.innerWidth }
    ];
    if (announce) report = tests.filter(t => t.pass).length + ' of ' + tests.length + ' checks passed.';
  }

  onMount(() => {
    embedded = window.self !== window.top;
    supported = window.PerformanceObserver?.supportedEntryTypes ?? [];
    const options = { reportAllChanges: true };
    onLCP(record, options);
    onINP(record, { ...options, durationThreshold: 16 });
    onCLS(record, options);
    const observer = new MutationObserver(() => check());
    const panel = document.querySelector('#match');
    if (panel) observer.observe(panel, { subtree: true, childList: true, characterData: true, attributes: true });
    const resize = () => check();
    window.addEventListener('resize', resize);
    tick().then(resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  });
</script>

<div class="split checks">
  <section aria-labelledby="accessibility">
    <div class="flex items-center justify-between">
      <h2 id="accessibility">Accessibility</h2>
      <button class="link" onclick={async () => { report = ''; await tick(); check(true); }}>Run checks</button>
    </div>
    <ul id="results">
      {#each tests as test}
        <li class="row">{test.label}<strong class={{ fail: !test.pass }}>{test.pass ? 'Pass' : 'Check'}</strong></li>
      {/each}
    </ul>
    <p role="status" class="note">{report || 'Checks apply to the current view.'}</p>
  </section>
  <section aria-labelledby="vitals">
    <h2 id="vitals">Core Web Vitals</h2>
    <ul id="vitals-list">
      {#each readings as metric}
        <li class="row">
          <span><abbr title={metric.title}>{metric.id}</abbr> ≤ {metric.target}</span>
          {#if metric.result}
            <span>{format(metric.result)}</span>
            <strong class={{ fail: metric.result.rating !== 'good' }}>{metric.result.rating === 'good' ? 'Good' : metric.result.rating === 'poor' ? 'Poor' : 'Needs work'}</strong>
          {:else if metric.id === 'LCP' && embedded && supported.includes(metric.api)}
            <a href="./" target="_blank" rel="noopener">Measure full screen</a>
          {:else}
            <span>{!supported.includes(metric.api) ? 'Unavailable' : metric.id === 'INP' ? 'Try a control' : 'Measuring'}</span>
          {/if}
        </li>
      {/each}
    </ul>
    <p class="note">Readings from this page in your browser.</p>
  </section>
</div>
