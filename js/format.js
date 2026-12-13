// Rupee amounts use Indian digit grouping (lakh / crore).
(() => {
  const grouped = new Intl.NumberFormat('en-IN');
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  const round = (n, digits) => Number(n.toFixed(digits));

  function inr(value) {
    const abs = Math.abs(value);
    if (abs >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
    return `₹${grouped.format(Math.round(value))}`;
  }

  // Axis ticks drop trailing zeros: ₹5 Cr, not ₹5.00 Cr.
  function inrAxis(value) {
    const abs = Math.abs(value);
    if (abs >= 1e7) return `₹${round(value / 1e7, 1)} Cr`;
    if (abs >= 1e5) return `₹${round(value / 1e5, 1)} L`;
    if (abs >= 1e3) return `₹${round(value / 1e3, 1)}k`;
    return `₹${value}`;
  }

  const count = (value) => grouped.format(Math.round(value));
  const percent = (ratio, digits = 1) => `${(ratio * 100).toFixed(digits)}%`;

  // Month keys are "YYYY-MM".
  const monthIndex = (key) => Number(key.slice(5, 7)) - 1;
  const monthShort = (key) => MONTHS[monthIndex(key)].slice(0, 3);
  const monthLabel = (key) => `${monthShort(key)} ${key.slice(2, 4)}`;
  const monthName = (key) => `${MONTHS[monthIndex(key)]} ${key.slice(0, 4)}`;

  window.Fmt = { inr, inrAxis, count, percent, monthShort, monthLabel, monthName };
})();