# Amazon India Dashboard

A single-page sales dashboard built from 10,000 Amazon India orders (Jan 2024 to Aug 2026). It is aimed at a non-technical reader: KPI cards, simple charts, and a few plain sentences under each section.

The page opens with the headline numbers (sales, profit, orders, units, average order value and margin) and a month-by-month trend. From there it covers which categories and products carry the business and which five products earn the least per rupee, how many orders end up delivered, shipped, returned or cancelled and what that costs in order value, and finally how sales and profit split across payment methods, fulfilment routes and states.

The year, category, state, payment and fulfilment filters apply to every section. You can also click a bar in the category, payment, fulfilment or state charts to filter by it; click again to clear.

## Running it

No install is needed. Open `index.html` in a browser. Chart.js is bundled in `vendor/`, so it works offline.

## Rebuilding the data

The dashboard reads `data/orders.js`, which is generated from the Excel workbook. Browsers block `fetch()` for local files, so the data is loaded as a script instead of reading the `.xlsx` directly.

If the workbook changes, regenerate the file:

```
pip install -r requirements.txt
python scripts/build_data.py
```

The script stops with an error if the workbook has empty cells, duplicate order IDs, an unknown order status, or a sales total that does not match price, quantity and discount. It prints nothing when it succeeds.

## Linting

```
npm install
npm run lint
```

ESLint is the only npm dependency and is not needed to run the dashboard.

## Folder structure

```
index.html            page layout
css/style.css         styles, including the dark theme
js/format.js          rupee, count, percent and month formatting
js/aggregate.js       filtering and roll-ups (totals, group by field)
js/charts.js          Chart.js wrappers
js/insights.js        the sentences under each section
js/app.js             filters, rendering, click-to-filter
data/                 source workbook and generated orders.js
scripts/build_data.py workbook to orders.js
vendor/               Chart.js 4.4.1
```

Scripts are plain files loaded in order from `index.html`, not ES modules, so the page also works when opened straight from disk.

## Data notes

- Total sales is the order value after discount, and it includes cancelled and returned orders. Those orders carry no profit in the source data, so the Revenue Lost card shows how much of the sales total never turned into kept revenue (about 10%).
- Orders, units and averages count every order, whatever its status.
- 2026 covers January to August only; the year filter labels it that way.
- Colours follow the system light or dark setting.