# Installation

## HACS

1. Open HACS, then the three-dot menu, **Custom repositories**.
2. Add `https://github.com/wawyed/heat-pump-house-card` with type **Dashboard**.
3. Install **Heat Pump House Card** and reload the browser.

## Manual

1. Download `heat-pump-house-card.js` from the
   [latest release](https://github.com/wawyed/heat-pump-house-card/releases/latest) into `config/www/`.
2. Under **Settings, Dashboards**, open the three-dot menu, **Resources**, and add
   `/local/heat-pump-house-card.js` as a **JavaScript module**.
3. When you update the file, change the address (for example add `?v=2`) so browsers fetch the new one.

## Add the card

Edit a dashboard, choose **Add card** and search for **Heat pump card**.
