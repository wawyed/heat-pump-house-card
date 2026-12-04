# Installation

## Marketplace

1. Go to **Settings**, **Marketplace** (administrators only).
2. Select **Add from link**, enter `wawyed/heat-pump-house-card` and select **Add**. If asked for a type,
   choose **Dashboard**.
3. Open **Heat Pump House Card**, select **Install**, then **Install** again.
4. Reload your browser.

The Marketplace asks you to connect GitHub if you haven't. It replaced HACS in Home Assistant 2026.11; on an
older version, add the repository to HACS as a custom repository of type **Dashboard**.

## Manual

1. Download `heat-pump-house-card.js` from the
   [latest release](https://github.com/wawyed/heat-pump-house-card/releases/latest) into `config/www/`.
2. Under **Settings, Dashboards**, open the three-dot menu, **Resources**, and add
   `/local/heat-pump-house-card.js` as a **JavaScript module**.
3. When you update the file, change the address (for example add `?v=2`) so browsers fetch the new one.

## Add the card

Edit a dashboard, choose **Add card** and search for **Heat pump card**.
