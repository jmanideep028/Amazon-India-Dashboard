(() => {
  const $ = (id) => document.getElementById(id);
  const { inr, count, percent } = Fmt;

  const FILTERS = [
    { key: 'year', all: 'All years' },
    { key: 'category', all: 'All categories' },
    { key: 'state', all: 'All states' },
    { key: 'payment', all: 'All methods' },
    { key: 'fulfillment', all: 'All methods' },
  ];
  const filters = {};
  const controls = {};

  ORDERS.forEach((order) => {
    order.year = order.date.slice(0, 4);
    order.month = order.date.slice(0, 7);
  });
  const lastMonth = ORDERS.reduce((latest, o) => (o.month > latest ? o.month : latest), '');
  const categoryOf = new Map(ORDERS.map((o) => [o.product, o.category]));

  // The newest year stops partway through, so the dropdown says where.
  function yearLabel(year) {
    const partial = year === lastMonth.slice(0, 4) && !lastMonth.endsWith('-12');
    return partial ? `${year} (Jan–${Fmt.monthShort(lastMonth)})` : year;
  }

  function buildFilterControls() {
    FILTERS.forEach(({ key, all }) => {
      const select = $(`filter-${key}`);
      select.add(new Option(all, 'all'));
      [...new Set(ORDERS.map((o) => o[key]))].sort().forEach((value) => {
        select.add(new Option(key === 'year' ? yearLabel(value) : value, value));
      });
      select.addEventListener('change', () => {
        filters[key] = select.value;
        redraw();
      });
      controls[key] = select;
      filters[key] = 'all';
    });
    $('reset').addEventListener('click', resetFilters);
  }

  function resetFilters() {
    FILTERS.forEach(({ key }) => {
      filters[key] = 'all';
      controls[key].value = 'all';
    });
    redraw();
  }

  // Clicking a bar filters to that value; clicking it again clears the filter.
  function toggleFilter(key, value) {
    filters[key] = filters[key] === value ? 'all' : value;
    controls[key].value = filters[key];
    redraw();
  }

  const kpiCard = (label, value, note, tone = '') =>
    `<div class="kpi ${tone}"><div class="label">${label}</div><div class="value">${value}</div><div class="note">${note}</div></div>`;

  const fillKpis = (id, cards) => { $(id).innerHTML = cards.join(''); };
  const fillNotes = (id, notes) => { $(id).innerHTML = notes.map((n) => `<li>${n}</li>`).join(''); };

  const monthlySeries = (rows) => Agg.groupBy(rows, 'month').sort((a, b) => a.name.localeCompare(b.name));

  function showOverview(months, totals) {
    const margin = Agg.margin(totals);
    fillKpis('kpis-overview', [
      kpiCard('Total sales', inr(totals.sales), 'Order value after discounts'),
      kpiCard('Total profit', inr(totals.profit), 'Money kept after costs'),
      kpiCard('Total orders', count(totals.orders), 'All orders placed'),
      kpiCard('Units sold', count(totals.units), 'Items across all orders'),
      kpiCard('Avg. order value', inr(totals.sales / totals.orders), 'Sales per order'),
      kpiCard('Profit margin', percent(margin), `₹${(margin * 100).toFixed(1)} profit per ₹100 of sales`),
    ]);

    Charts.monthlyTrend('chart-trend', {
      labels: months.map((m) => Fmt.monthLabel(m.name)),
      sales: months.map((m) => m.sales),
      profit: months.map((m) => m.profit),
      margins: months.map(Agg.margin),
    });
    fillNotes('insight-overview', Insights.overviewNotes(months, totals));
  }

  function showProducts(rows) {
    // Category charts ignore the category filter so every category stays visible.
    const categories = Agg.groupBy(Agg.applyFilters(ORDERS, filters, 'category'), 'category').sort(Agg.bySales);
    const names = categories.map((c) => c.name);
    const selected = names.indexOf(filters.category);

    const drawCategoryBars = (id, label, field, color, format, axisFormat) => Charts.rankedBars(id, {
      labels: names,
      series: [{ label, data: categories.map((c) => c[field]), color }],
      format,
      axisFormat,
      selected,
      onPick: (i) => toggleFilter('category', names[i]),
    });
    drawCategoryBars('chart-category-sales', 'Sales', 'sales', 'sales', inr, Fmt.inrAxis);
    drawCategoryBars('chart-category-profit', 'Profit', 'profit', 'profit', inr, Fmt.inrAxis);
    drawCategoryBars('chart-category-units', 'Units', 'units', 'units', count, count);

    const productList = Agg.groupBy(rows, 'product').sort(Agg.bySales);
    const top = productList.slice(0, 10);
    Charts.rankedBars('chart-top-products', {
      labels: top.map((p) => p.name),
      series: [{ label: 'Sales', data: top.map((p) => p.sales), color: 'sales' }],
    });

    const lowMargin = [...productList].sort((a, b) => Agg.margin(a) - Agg.margin(b)).slice(0, 5);
    const rowHtml = (p) => `<tr><td>${p.name}<small>${categoryOf.get(p.name)}</small></td>` +
      `<td class="num">${inr(p.sales)}</td><td class="num">${percent(Agg.margin(p))}</td></tr>`;
    $('table-low-margin').innerHTML =
      '<thead><tr><th>Product</th><th class="num">Sales</th><th class="num">Margin</th></tr></thead>' +
      `<tbody>${lowMargin.map(rowHtml).join('')}</tbody>`;

    fillNotes('insight-products', Insights.productNotes(categories, productList, lowMargin));
  }

  function showOrderStatus(totals) {
    fillKpis('kpis-status', [
      kpiCard('Delivered orders', count(totals.delivered), `${percent(totals.delivered / totals.orders)} of all orders`),
      kpiCard('Shipped orders', count(totals.shipped), 'On the way, not yet delivered'),
      kpiCard('Returned orders', count(totals.returned), 'Sent back by customers', 'loss'),
      kpiCard('Cancelled orders', count(totals.cancelled), 'Cancelled before delivery', 'loss'),
      kpiCard('Return rate', percent(totals.returned / totals.orders), 'Returned ÷ all orders', 'loss'),
      kpiCard('Cancellation rate', percent(totals.cancelled / totals.orders), 'Cancelled ÷ all orders', 'loss'),
      kpiCard('Revenue lost', inr(totals.lostSales), `${percent(totals.lostSales / totals.sales)} of order value`, 'loss'),
    ]);
    Charts.statusDonut('chart-status', totals);

    const categories = Agg.groupBy(Agg.applyFilters(ORDERS, filters, 'category'), 'category')
      .sort((a, b) => Agg.lossRate(b) - Agg.lossRate(a));
    const names = categories.map((c) => c.name);
    const ratePct = (c, field) => (c[field] / c.orders) * 100;
    Charts.rankedBars('chart-loss', {
      labels: names,
      series: [
        { label: 'Returned', data: categories.map((c) => ratePct(c, 'returned')), color: 'returned' },
        { label: 'Cancelled', data: categories.map((c) => ratePct(c, 'cancelled')), color: 'cancelled' },
      ],
      format: (v) => `${v.toFixed(1)}%`,
      axisFormat: (v) => `${v}%`,
      note: (item) => ` (${count(categories[item.dataIndex][item.datasetIndex === 0 ? 'returned' : 'cancelled'])} orders)`,
      stacked: true,
      selected: names.indexOf(filters.category),
      onPick: (i) => toggleFilter('category', names[i]),
    });
    fillNotes('insight-status', Insights.statusNotes(totals, categories));
  }

  // Sales and profit bars for one dimension; that dimension's own filter is skipped so all options show.
  function drawSalesProfitBars(canvasId, key) {
    const groups = Agg.groupBy(Agg.applyFilters(ORDERS, filters, key), key).sort(Agg.bySales);
    const names = groups.map((g) => g.name);
    Charts.rankedBars(canvasId, {
      labels: names,
      series: [
        { label: 'Sales', data: groups.map((g) => g.sales), color: 'sales' },
        { label: 'Profit', data: groups.map((g) => g.profit), color: 'profit' },
      ],
      selected: names.indexOf(filters[key]),
      onPick: (i) => toggleFilter(key, names[i]),
    });
    return groups;
  }

  function showChannelsAndRegions() {
    const payments = drawSalesProfitBars('chart-payment', 'payment');
    const fulfilments = drawSalesProfitBars('chart-fulfillment', 'fulfillment');
    const states = drawSalesProfitBars('chart-state-money', 'state');

    const statesByOrders = [...states].sort((a, b) => b.orders - a.orders);
    const stateNames = statesByOrders.map((s) => s.name);
    Charts.rankedBars('chart-state-orders', {
      labels: stateNames,
      series: [{ label: 'Orders', data: statesByOrders.map((s) => s.orders), color: 'units' }],
      format: count,
      axisFormat: count,
      selected: stateNames.indexOf(filters.state),
      onPick: (i) => toggleFilter('state', stateNames[i]),
    });
    fillNotes('insight-markets', Insights.marketNotes(payments, fulfilments, states));
  }

  function redraw() {
    const rows = Agg.applyFilters(ORDERS, filters);
    $('empty').hidden = rows.length > 0;
    $('content').hidden = rows.length === 0;
    if (!rows.length) {
      $('meta').textContent = '';
      Charts.clearAll();
      return;
    }

    const totals = Agg.totalsFor(rows);
    const months = monthlySeries(rows);
    $('meta').innerHTML = `<b>${count(rows.length)}</b> orders in view · ` +
      `${Fmt.monthName(months[0].name)} to ${Fmt.monthName(months.at(-1).name)}`;

    showOverview(months, totals);
    showProducts(rows);
    showOrderStatus(totals);
    showChannelsAndRegions();
  }

  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  buildFilterControls();
  redraw();
  // Colours are read when a chart is drawn, so redraw if the system theme flips.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
})();