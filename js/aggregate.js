(() => {
  const FILTER_KEYS = ['year', 'category', 'state', 'payment', 'fulfillment'];

  // `skip` leaves one filter out, so a chart can list every option of the
  // dimension it controls while still highlighting the current pick.
  function applyFilters(orders, filters, skip) {
    const active = FILTER_KEYS.filter((key) => key !== skip && filters[key] !== 'all');
    return orders.filter((order) => active.every((key) => order[key] === filters[key]));
  }

  const emptyTotals = () => ({
    sales: 0, profit: 0, units: 0, orders: 0,
    delivered: 0, shipped: 0, returned: 0, cancelled: 0, lostSales: 0,
  });

  function addOrder(totals, order) {
    totals.sales += order.sales;
    totals.profit += order.profit;
    totals.units += order.units;
    totals.orders += 1;
    // Returned and cancelled orders keep their sales value but have zero profit
    // in the source, so lostSales is the revenue that was never kept.
    // build_data.py rejects any status other than the four counted here.
    const status = order.status.toLowerCase();
    totals[status] += 1;
    if (status === 'returned' || status === 'cancelled') totals.lostSales += order.sales;
  }

  function totalsFor(orders) {
    const totals = emptyTotals();
    orders.forEach((order) => addOrder(totals, order));
    return totals;
  }

  function groupBy(orders, field) {
    const groups = new Map();
    orders.forEach((order) => {
      const name = order[field];
      if (!groups.has(name)) groups.set(name, { name, ...emptyTotals() });
      addOrder(groups.get(name), order);
    });
    return [...groups.values()];
  }

  const margin = (t) => t.profit / t.sales;
  const lossRate = (t) => (t.returned + t.cancelled) / t.orders;
  const bySales = (a, b) => b.sales - a.sales;

  window.Agg = { applyFilters, totalsFor, groupBy, margin, lossRate, bySales };
})();