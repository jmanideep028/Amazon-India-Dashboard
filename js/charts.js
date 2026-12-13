// Chart colours come from the CSS variables, so light and dark mode share one palette.
(() => {
  const COLOR_NAMES = ['ink', 'muted', 'grid', 'surface', 'sales', 'profit', 'units',
    'delivered', 'shipped', 'returned', 'cancelled'];
  const charts = {};

  const readTheme = () => {
    const styles = getComputedStyle(document.documentElement);
    return Object.fromEntries(COLOR_NAMES.map((name) => [name, styles.getPropertyValue(`--${name}`).trim()]));
  };

  function mount(id, config) {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(document.getElementById(id), config);
  }

  function clearAll() {
    Object.values(charts).forEach((chart) => chart.destroy());
    Object.keys(charts).forEach((id) => delete charts[id]);
  }

  function baseOptions(t, showLegend) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: {
          display: showLegend,
          labels: { color: t.ink, usePointStyle: true, boxWidth: 10, boxHeight: 10 },
        },
        tooltip: {
          backgroundColor: t.ink,
          titleColor: t.surface,
          bodyColor: t.surface,
          padding: 10,
          cornerRadius: 6,
        },
      },
    };
  }

  const valueAxis = (t, format, stacked = false) => ({
    beginAtZero: true,
    stacked,
    grid: { color: t.grid },
    border: { display: false },
    ticks: { color: t.muted, maxTicksLimit: 6, callback: format },
  });

  // Fade every bar except the selected one (-1 means nothing is selected).
  const shade = (color, index, selected) => (selected < 0 || selected === index ? color : `${color}55`);

  function monthlyTrend(id, { labels, sales, profit, margins }) {
    const t = readTheme();
    const options = baseOptions(t, true);
    options.interaction = { mode: 'index', intersect: false };
    options.plugins.tooltip.callbacks = {
      label: (item) => ` ${item.dataset.label}: ${Fmt.inr(item.raw)}`,
      afterBody: (items) => `Margin: ${Fmt.percent(margins[items[0].dataIndex])}`,
    };
    options.scales = {
      x: { grid: { display: false }, ticks: { color: t.muted, maxRotation: 0, maxTicksLimit: 12 } },
      y: valueAxis(t, Fmt.inrAxis),
    };

    const area = (label, data, color) => ({
      label, data, borderColor: color, backgroundColor: `${color}22`,
      fill: true, tension: 0.3, borderWidth: 2.5, pointRadius: 2, pointHoverRadius: 5,
    });
    mount(id, {
      type: 'line',
      data: { labels, datasets: [area('Sales', sales, t.sales), area('Profit', profit, t.profit)] },
      options,
    });
  }

  // `series` is [{ label, data, color }] where color is a theme key. Passing
  // `onPick` makes the bars clickable; `selected` is the index to keep highlighted.
  function rankedBars(id, { labels, series, format = Fmt.inr, axisFormat = Fmt.inrAxis,
    selected = -1, onPick, stacked = false, note }) {
    const t = readTheme();
    const options = baseOptions(t, series.length > 1);
    options.indexAxis = 'y';
    options.plugins.tooltip.callbacks = {
      label: (item) => ` ${item.dataset.label}: ${format(item.raw)}${note ? note(item) : ''}`,
    };
    options.scales = {
      x: valueAxis(t, axisFormat, stacked),
      y: { stacked, grid: { display: false }, border: { display: false }, ticks: { color: t.ink } },
    };
    if (onPick) {
      // A pick redraws (and destroys) this chart, so let Chart.js finish the click first.
      options.onClick = (_, elements) => {
        if (elements.length) setTimeout(onPick, 0, elements[0].index);
      };
      options.onHover = (event, elements) => {
        event.native.target.style.cursor = elements.length ? 'pointer' : 'default';
      };
    }

    mount(id, {
      type: 'bar',
      data: {
        labels,
        datasets: series.map((s) => ({
          label: s.label,
          data: s.data,
          backgroundColor: labels.map((_, i) => shade(t[s.color], i, selected)),
          borderRadius: 3,
          barPercentage: series.length > 1 ? 0.85 : 0.7,
          categoryPercentage: 0.8,
        })),
      },
      options,
    });
  }

  function statusDonut(id, totals) {
    const t = readTheme();
    const parts = [
      ['Delivered', totals.delivered, t.delivered],
      ['Shipped', totals.shipped, t.shipped],
      ['Returned', totals.returned, t.returned],
      ['Cancelled', totals.cancelled, t.cancelled],
    ];
    const options = baseOptions(t, true);
    options.cutout = '62%';
    options.plugins.legend.position = 'bottom';
    options.plugins.tooltip.callbacks = {
      label: (item) => ` ${item.label}: ${Fmt.count(item.raw)} orders (${Fmt.percent(item.raw / totals.orders)})`,
    };
    mount(id, {
      type: 'doughnut',
      data: {
        labels: parts.map((p) => p[0]),
        datasets: [{
          data: parts.map((p) => p[1]),
          backgroundColor: parts.map((p) => p[2]),
          borderColor: t.surface,
          borderWidth: 2,
        }],
      },
      options,
    });
  }

  window.Charts = { rankedBars, monthlyTrend, statusDonut, clearAll };
})();