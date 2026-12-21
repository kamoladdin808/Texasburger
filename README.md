# Texas Burger

A responsive, five-page restaurant frontend demo for Texas Burger in Urgench.

## Run locally

Install Node.js 20.19+ or 22.12+, then run these commands from this folder.

    npm install
    npm run dev

Open the local URL printed by Vite. To build and preview the production version, run npm run build and npm run preview.

## Pages

- / Home
- /menu Menu, with search, categories, product details and extras
- /about Brand story and values
- /contact Editable restaurant details and map placeholder
- /cart Persistent cart and demo checkout

The cart and language choice are saved in browser local storage. The initial language is English. Russian and Uzbek are available in the language switcher. Checkout is a demo and sends no order or payment.

## Edit content

- src/data.js contains sample products, prices, availability, extras and the restaurantDetails fields.
- src/copy.js contains the English, Russian and Uzbek interface copy.
- src/style.css and src/studio.css contain the design tokens and responsive styles. src/experience.css contains the interactive hero styling.
- public/images contains illustrative food and atmosphere photos. These are not photographs of the actual restaurant.

Leave contact fields empty until verified details are available. The optional mapsEmbed field accepts a Google Maps embed URL. Social fields accept full URLs. Prices, descriptions and availability are illustrative demo data.

## Deployment

Deploy the contents of dist after building. Configure your host to serve index.html for routes such as /menu and /cart. A Netlify-compatible _redirects file is included. The project assumes deployment at the domain root.

## Assets

Photography is sourced from Unsplash and is used under the Unsplash License. Original image identifiers and links are listed in ASSET-CREDITS.md. Fonts are served locally. Their font licenses are in public/fonts/licenses.

## Verification

The production build and Chrome layouts were checked. Menu filtering, product extras, quantity, cart persistence, demo checkout, mobile navigation and language switching were exercised.

## Motion and design

GSAP and ScrollTrigger drive the hero entrance, image parallax, section reveals, animated category indicator and filtered product transitions. Motion is reduced when the operating system requests it. The homepage hero uses a framed burger photograph and an interactive carousel. The restaurant palette is used throughout.

See DESIGN-REFERENCES.md for the supplied design references and their application. The food gallery supports scroll-driven and touch navigation.
