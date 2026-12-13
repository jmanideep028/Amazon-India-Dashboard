// Each function returns HTML strings for the matching <ul> in index.html.
(() => {
  const { inr, count, percent: pct, monthName } = Fmt;
  const { margin, lossRate } = Agg;

  const total = (groups, field) => groups.reduce((sum, g) => sum + g[field], 0);
  const change = (now, before) => (before ? (now - before) / before : null);
  const direction = (c) => (c >= 0 ? `up <b>${pct(c)}</b>` : `down <b>${pct(-c)}</b>`);

  // `months` is sorted oldest to newest.
  function overviewNotes(months, totals) {
    const notes = [];

    if (months.length >= 12) {
      const recent = months.slice(-6);
      const earlier = months.slice(-12, -6);
      const salesNow = total(recent, 'sales');
      const profitNow = total(recent, 'profit');
      const salesChange = change(salesNow, total(earlier, 'sales'));
      const profitChange = change(profitNow, total(earlier, 'profit'));
      // A filtered view can have an earlier half with no profit at all.
      if (salesChange !== null && profitChange !== null) {
        notes.push(`In the last 6 months sales were <b>${inr(salesNow)}</b>, ${direction(salesChange)} on the 6 months before. ` +
          `Profit was <b>${inr(profitNow)}</b>, ${direction(profitChange)}.`);
      }
    }

    const best = months.reduce((a, b) => (b.sales > a.sales ? b : a));
    const weakest = months.reduce((a, b) => (b.sales < a.sales ? b : a));
    notes.push(`Best month: <b>${monthName(best.name)}</b> (${inr(best.sales)}). ` +
      `Weakest month: <b>${monthName(weakest.name)}</b> (${inr(weakest.sales)}).`);
    notes.push(`Profit margin is <b>${pct(margin(totals))}</b>, and the average order is worth ` +
      `<b>${inr(totals.sales / totals.orders)}</b>.`);
    return notes;
  }

  // `categories` and `productList` are sorted by sales, highest first.
  function productNotes(categories, productList, lowMargin) {
    const lead = categories[0];
    const notes = [`<b>${lead.name}</b> leads with <b>${inr(lead.sales)}</b> in sales, ` +
      `<b>${pct(lead.sales / total(categories, 'sales'), 0)}</b> of the total.`];

    if (categories.length > 1) {
      const byMargin = [...categories].sort((a, b) => margin(b) - margin(a));
      const top = byMargin[0];
      const bottom = byMargin[byMargin.length - 1];
      notes.push(`Best margin: <b>${top.name}</b> at ${pct(margin(top))}. ` +
        `Lowest margin: <b>${bottom.name}</b> at ${pct(margin(bottom))}.`);
    }

    const best = productList[0];
    const smallest = productList[productList.length - 1];
    notes.push(`Best-selling product: <b>${best.name}</b> (${inr(best.sales)}). ` +
      `Smallest seller: <b>${smallest.name}</b> (${inr(smallest.sales)}).`);

    notes.push(`<b>${lowMargin[0].name}</b> earns the thinnest margin (${pct(margin(lowMargin[0]))}), ` +
      'so it is the first product to review for pricing or cost.');
    return notes;
  }

  function statusNotes(totals, categories) {
    const lost = totals.returned + totals.cancelled;
    const notes = [
      `<b>${count(lost)}</b> of ${count(totals.orders)} orders (<b>${pct(lossRate(totals))}</b>) were returned or cancelled, ` +
      `worth <b>${inr(totals.lostSales)}</b> in order value.`,
      `Return rate is <b>${pct(totals.returned / totals.orders)}</b> and cancellation rate is ` +
      `<b>${pct(totals.cancelled / totals.orders)}</b>. <b>${pct(totals.delivered / totals.orders)}</b> of orders are delivered ` +
      `and <b>${pct(totals.shipped / totals.orders)}</b> are still on the way.`,
    ];
    if (categories.length > 1) {
      const worst = [...categories].sort((a, b) => lossRate(b) - lossRate(a))[0];
      notes.push(`<b>${worst.name}</b> loses the largest share of its orders: <b>${pct(lossRate(worst))}</b> ` +
        'returned or cancelled.');
    }
    return notes;
  }

  // All three arguments are sorted by sales, highest first.
  function marketNotes(payments, fulfilments, states) {
    const paymentTotal = total(payments, 'sales');
    const topPayment = payments[0];
    const notes = [`<b>${topPayment.name}</b> is the biggest payment method with <b>${inr(topPayment.sales)}</b> ` +
      `(<b>${pct(topPayment.sales / paymentTotal, 0)}</b> of sales).`];

    const cod = payments.find((p) => /COD/.test(p.name));
    if (cod && cod !== topPayment) {
      notes.push(`Cash on Delivery brings ${pct(cod.sales / paymentTotal, 0)} of sales, ` +
        'so part of the business depends on cash being collected at the door.');
    }

    const route = fulfilments[0];
    notes.push(`<b>${route.name}</b> is the main fulfilment route with <b>${pct(route.sales / total(fulfilments, 'sales'), 0)}</b> ` +
      `of sales and a margin of ${pct(margin(route))}.`);

    const topStates = states.slice(0, 3);
    notes.push(`<b>${states[0].name}</b> is the biggest market (${inr(states[0].sales)}). ` +
      `The top ${topStates.length} states (${topStates.map((s) => s.name).join(', ')}) make up ` +
      `<b>${pct(total(topStates, 'sales') / total(states, 'sales'), 0)}</b> of sales.`);

    if (states.length > 1) {
      const smallest = states[states.length - 1];
      notes.push(`Smallest market: <b>${smallest.name}</b> (${inr(smallest.sales)}), the clearest room to grow.`);
    }
    return notes;
  }

  window.Insights = { overviewNotes, productNotes, statusNotes, marketNotes };
})();