// A stored ZIP keeps the existing compressed product media intact.
const crcTable = Uint32Array.from({length: 256}, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  }
  return value >>> 0;
});

function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(entries) {
  const encoder = new TextEncoder();
  const files = entries.map(([path, body]) => ({
    name: encoder.encode(path), body, crc: checksum(body), offset: 0
  }));
  const size = files.reduce((total, file) => total + 76 + 2 * file.name.length + file.body.length, 22);
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  let offset = 0;
  function uint16(value) { view.setUint16(offset, value, true); offset += 2; }
  function uint32(value) { view.setUint32(offset, value, true); offset += 4; }
  function append(value) { bytes.set(value, offset); offset += value.length; }
  function header(file) {
    uint16(20); uint16(0x800); // ZIP 2.0, UTF-8 names
    uint16(0); uint16(0); uint16(0x5d86); // stored, DOS time and date
    uint32(file.crc); uint32(file.body.length); uint32(file.body.length);
    uint16(file.name.length); uint16(0);
  }
  for (const file of files) {
    file.offset = offset;
    uint32(0x04034b50);
    header(file);
    append(file.name);
    append(file.body);
  }
  const directory = offset;
  for (const file of files) {
    uint32(0x02014b50); uint16(20);
    header(file);
    uint16(0); uint16(0); uint16(0); uint32(0); uint32(file.offset);
    append(file.name);
  }
  const directorySize = offset - directory;
  uint32(0x06054b50); uint16(0); uint16(0); uint16(files.length); uint16(files.length);
  uint32(directorySize); uint32(directory); uint16(0);
  return bytes;
}
const filenames = [
  "assets/fw-pay-amex.png",
  "assets/fw-pay-apple_pay.png",
  "assets/fw-pay-google_pay.png",
  "assets/fw-pay-mastercard.png",
  "assets/fw-pay-paypal.png",
  "assets/fw-pay-visa.png",
  "assets/fw-protocol-ashwagandha.webp",
  "assets/fw-protocol-citrulline.webp",
  "assets/fw-protocol-contents.webp",
  "assets/fw-protocol-front.webp",
  "assets/fw-protocol-gym.webp",
  "assets/fw-protocol-kitchen.webp",
  "assets/fw-protocol-maca.webp",
  "assets/fw-protocol-magnesium.webp",
  "assets/fw-protocol-morning.webp",
  "assets/fw-protocol-oil.webp",
  "assets/fw-protocol-system.webp",
  "assets/fw-protocol-travel.webp",
  "assets/fw-protocol-zinc.webp",
  "assets/fw-ingredient-1.svg",
  "assets/fw-ingredient-2.svg",
  "assets/fw-ingredient-3.webp",
  "assets/fw-ingredient-4.svg",
  "assets/fw-ingredient-5.webp",
  "assets/fw-ingredient-6.webp",
  "assets/fw-ingredient-7.svg",
  "assets/fw-ingredient-8.svg",
  "assets/fw-ingredient-9.webp",
  "assets/fw-alex-note.m4a",
  "assets/fw-alex.jpg",
  "assets/fw-core-capsule.webp",
  "assets/fw-vitality-capsule.webp",
  "assets/fw-omega-capsule.webp",
  "assets/fw-separate-bottles.webp",
  "assets/fw-pack-flatlay.webp",
  "assets/fw-ap.webp",
  "assets/fw-benzinga.webp",
  "assets/fw-box-overview.webp",
  "assets/fw-core-label.webp",
  "assets/fw-creator-1.jpg",
  "assets/fw-creator-1.mp4",
  "assets/fw-creator-2.jpg",
  "assets/fw-creator-2.mp4",
  "assets/fw-creator-3.jpg",
  "assets/fw-creator-3.mp4",
  "assets/fw-creator-4.jpg",
  "assets/fw-creator-4.mp4",
  "assets/fw-dispenser.webp",
  "assets/fw-eat-this.webp",
  "assets/fw-feliche-r.jpg",
  "assets/fw-feliche-r.mp4",
  "assets/fw-formula-overview.webp",
  "assets/fw-jeremy-b.jpg",
  "assets/fw-jeremy-b.mp4",
  "assets/fw-jordan-b.jpg",
  "assets/fw-jordan-b.mp4",
  "assets/fw-justin-b.jpg",
  "assets/fw-justin-b.mp4",
  "assets/fw-label-guide.webp",
  "assets/fw-mens-fitness.webp",
  "assets/fw-mike-d.jpg",
  "assets/fw-mike-d.mp4",
  "assets/fw-montserrat-license.txt",
  "assets/fw-montserrat.woff",
  "assets/fw-omega-label.webp",
  "assets/fw-one-pack.jpg",
  "assets/fw-parade.webp",
  "assets/fw-pierson-h.jpg",
  "assets/fw-pierson-h.mp4",
  "assets/fw-pouches.webp",
  "assets/fw-roudolph-c.jpg",
  "assets/fw-roudolph-c.mp4",
  "assets/fw-store.css",
  "assets/product-page.css",
  "assets/fw-store.js",
  "assets/fw-trail.webp",
  "assets/fw-training-pouch.webp",
  "assets/fw-vitality-label.webp",
  "assets/fw-wordmark.webp",
  "assets/fw-yahoo.webp",
  "config/settings_data.json",
  "config/settings_schema.json",
  "layout/bult-fieldwork.liquid",
  "layout/bult-offer.liquid",
  "layout/theme.liquid",
  "locales/en.default.json",
  "sections/fw-advisors.liquid",
  "sections/fw-timeline.liquid",
  "sections/fw-recognition.liquid",
  "sections/fw-product-guarantee.liquid",
  "sections/fw-product-founder.liquid",
  "sections/fw-packet-simplicity.liquid",
  "sections/fw-fit.liquid",
  "sections/fw-closing-cta.liquid",
  "sections/fw-alternatives.liquid",
  "sections/fw-assurance.liquid",
  "sections/fw-campaign.liquid",
  "sections/fw-cart-drawer.liquid",
  "sections/fw-comparison.liquid",
  "sections/fw-details.liquid",
  "sections/fw-formulas.liquid",
  "sections/fw-founder.liquid",
  "sections/fw-home-order.liquid",
  "sections/fw-ingredients.liquid",
  "sections/fw-monthly-offer.liquid",
  "sections/fw-protocol.liquid",
  "sections/fw-reviews.liquid",
  "sections/fw-routine.liquid",
  "sections/fw-spotlight.liquid",
  "sections/fw-videos.liquid",
  "snippets/fw-arrival.liquid",
  "snippets/fw-buyer-reviews.liquid",
  "snippets/fw-buy-notes.liquid",
  "snippets/fw-buy-videos.liquid",
  "snippets/fw-frontrow.liquid",
  "snippets/fw-creator-card.liquid",
  "snippets/fw-buy.liquid",
  "snippets/fw-arrow.liquid",
  "snippets/fw-media-url.liquid",
  "snippets/fw-plan-figure.liquid",
  "snippets/fw-offer-voice.liquid",
  "snippets/fw-policy-links.liquid",
  "snippets/fw-product-url.liquid",
  "snippets/fw-refund.liquid",
  "snippets/fw-renewal.liquid",
  "templates/404.liquid",
  "templates/article.liquid",
  "templates/blog.liquid",
  "templates/cart.liquid",
  "templates/collection.liquid",
  "templates/index.json",
  "templates/list-collections.liquid",
  "templates/page.contact.liquid",
  "templates/page.liquid",
  "templates/product.fieldwork.json",
  "templates/product.json",
  "templates/product.monthly-offer.json",
  "templates/product.protocol.json",
  "templates/search.liquid"
];
const button = document.querySelector('#download');
const status = document.querySelector('#status');
button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Preparing your theme…';
  try {
    const entries = [];
    for (let i = 0; i < filenames.length; i += 6) {
      const chunk = await Promise.all(filenames.slice(i,i+6).map(async name => {
        const response = await fetch('../shopify/' + name);
        if (!response.ok) throw new Error(name);
        return [name,new Uint8Array(await response.arrayBuffer())];
      }));
      entries.push(...chunk);
      status.textContent = 'Preparing theme files · ' + entries.length + ' of ' + filenames.length;
    }
    const url = URL.createObjectURL(new Blob([zip(entries)], {type:'application/zip'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'BULT-Shopify-Theme.zip';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
    status.textContent = 'Your theme ZIP is ready.';
  } catch {
    status.textContent = 'The theme could not be downloaded. Please try again.';
  } finally {
    button.disabled = false;
  }
});
