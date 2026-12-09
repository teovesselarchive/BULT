# BULT Shopify theme

Upload the complete BULT-Shopify-Theme.zip under Online Store → Themes → Import theme → Upload zip file. Preview the draft before publishing. This is a standalone one-product theme. BULT’s existing store supplies its catalog, checkout, selling plans, policy records, and content pages. Any layouts or app embeds unique to another theme need a separate review in the draft.

The product.protocol template matches the current Shopify product assignment. The fieldwork template uses the same sections. The monthly-offer template is the ad landing page. The advisor blocks are editable in the product template. Their fallback portraits use BULT’s original Shopify-hosted photos.

The design pulls policies from the store. For installation on another shop, the companion backup contains all six original policy bodies as HTML for Settings → Policies. Configure the destination shop’s privacy choices page and check links to BULT.com. Theme uploads do not populate legal settings or change subscription rules.

## Men’s Daily Protocol product page

The live-preview HTML, Shopify sections, purchase tests, and theme downloads are maintained in this repository. The three product template aliases share the same section order. The customer stories and clinician reviews live in the reviews section, and its theme-editor blocks accept a reviews app extension.

The product page works with its packaged content. The following optional product metafields can override it after you add approved entries to Shopify. Keep numeric doses aligned with the current package label. Keep the anchors listed below stable for deep links.

| Product metafield | Type | Entry fields |
| --- | --- | --- |
| `custom.ingredients` | List of `bult_ingredient` references | `formula` (Core, Vitality, or Omega), `name`, `dose`, `unit`, `purpose_text` (optional, exclude the asterisk), `evidence_strength`, `pmid_url` |
| `custom.testimonials` | List of `bult_testimonial` references | `name`, `quote`, `age`, `context`, `verified` (boolean), `publish_consent` (boolean) |
| `custom.comparison_rows` | List of `bult_compare_row` references | `label`, `bult`, `multivitamin`, `separate_bottles` |
| `custom.faq` | List of `bult_faq` references | `anchor` (short stable handle), `question`, `answer` (rich text) |
| `custom.coa_file` | File reference | Current batch certificate PDF |

Plug the verified Klaviyo Reviews app block into the customer stories section. Use the app to manage review ratings, theme tags and post-purchase requests. Approve advisor portraits and quotes in the testing section only after confirming permission and title wording. Use BULT’s records to confirm any future outcome claims, competitor pricing, or expanded guarantee terms. The packaged timeline describes the routine and individual experience. The current formula and safety copy link to the source label information and BULT FAQ.

Section impressions publish `bult_section_view` and closing or sticky actions publish `bult_purchase_cta`. The Shopify publisher runs when analytics consent is present. Map these custom events to the store’s configured pixel or reporting integration. Use editable recognition copy to test alternate headlines. Review post-purchase email and homepage press-logo substantiation in their respective systems before changing either.

Run `node --test tests/purchase-flow.test.cjs` before packaging a theme. Preview the product in the theme editor to verify app blocks, payments and inventory in Shopify before publishing it.
