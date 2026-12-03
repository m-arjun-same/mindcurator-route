/* Mind Curator Studio — content. Facts only from mind-curator-theme.md. */
window.MC = window.MC || {};
MC.CONFIG = {
  SHOW_PRICES: true,           // single switch for the package prices
  WHATSAPP: '919398359538',
  PHONE_LABEL: '+91 93983 59538',
  EMAIL: 'themindcuratorstudio@gmail.com',
  INSTAGRAM: 'themindcurator_studio'
};
MC.FACTS = [
  'Mind Curator Studio is a web studio in Hyderabad, India.',
  'Every project starts with a free sample homepage.',
  'We build only after a reply or a yes. Never cold.',
  'Websites are mobile-first, responsive and custom-made for the business.',
  'The process has 8 steps and 4 documents.',
  'The domain is registered in the client\u2019s name, at actual cost.',
  'Handover includes files, access and 7-day support.'
];
MC.PACKAGES = [
  { id: 'basic', name: 'Basic', inr: '\u20B95,000', usd: '$50', sub: 'Static website', l: 'Up to 2 pages', r: '1 revision', veh: 'convertible', pal: 0 },
  { id: 'advance', name: 'Advance', inr: '\u20B910,000', usd: '$150', sub: 'Enquiry / booking form', l: 'Up to 5 pages', r: '2 revisions', veh: 'suv', pal: 2 },
  { id: 'premium', name: 'Premium', inr: '\u20B920,000', usd: '$300', sub: 'Interactive website', l: 'Pages as required', r: 'Booking system', veh: 'van', pal: 5 },
  /* care plan: optional, separate from the build price, quoted per client. No number exists, so none is shown. */
  { id: 'care', name: 'Care plan', quote: 'Quoted per client', sub: 'Edits, maintenance, SEO, hosting, domain', l: 'Optional', r: 'After launch', veh: 'van', pal: 7, lm: 7 }
];
MC.DOCS = [
  { n: 1, name: 'Project Brief & Proposal Acceptance', step: 'quote' },
  { n: 2, name: 'Sales Agreement / Service Agreement', step: 'quote' },
  { n: 3, name: 'Invoice', step: 'go-live' },
  { n: 4, name: 'Transfer Document / Handover', step: 'handover' }
];
MC.PATHS = [
  { name: 'Procedural', text: 'The full road: understand the business, free sample, written quote and agreement, mobile-first build, approval with revision rounds, invoice and go-live, handover, optional after-care.' },
  { name: 'Non-procedural', text: 'The short road: direct talk, design, direct transfer.' }
];
MC.DOCTEXT = ['What will be built, written down and accepted before the build begins.', 'The agreement between you and the studio for the work.', 'Itemised, 50% advance and 50% balance.', 'Files, access, domain in the client\u2019s name and 7-day support.'];
MC.CARE = 'The optional care plan covers edits, maintenance, SEO, hosting, and domain control and management. It is separate from the build price and quoted for each client.';
MC.STEPS = [
  { slug: 'understand', name: 'Understand', full: 'Understand the business', nick: 'First Conversation',
    headline: ['YOUR BUSINESS', 'COMES', 'BEFORE', 'ANY DESIGN', 'IS DRAWN'],
    aboutHead: 'A WEBSITE MADE FOR ONE BUSINESS: YOURS',
    about: ['Every project begins with understanding the business. What it does and who it serves decides what gets built.',
            'Mind Curator Studio makes interactive, design-led websites: landing pages, portfolio sites, full business sites and interactive sites, plus consulting.'],
    stops: ['Landing pages', 'Portfolio sites', 'Business sites', 'Interactive sites', 'Consulting'],
    storiesIntro: 'Live websites from the studio. Open any of them and see the work for yourself.',
    papersTitle: 'Two ways to work', papersLabel: 'Path',
    papers: [
      { name: 'Procedural', text: 'The full road: understand the business, free sample, written quote and agreement, mobile-first build, approval with revision rounds, invoice and go-live, handover, optional after-care.' },
      { name: 'Non-procedural', text: 'The short road: direct talk, design, direct transfer.' }
    ] },
  { slug: 'free-sample', name: 'Free Sample', full: 'Free sample first', nick: 'Sample Before Anything',
    headline: ['A FREE', 'SAMPLE', 'HOMEPAGE', 'COMES BEFORE', 'ANY BILL'],
    aboutHead: 'SEE IT FIRST. DECIDE AFTER.',
    about: ['You get a free sample homepage first. Nothing is asked for upfront.',
            'The studio builds only after a reply or a yes, never cold. You pay only after you receive it and love it.'],
    stops: ['You say yes', 'Sample homepage', 'You receive it', 'You love it', 'Then we go on'],
    storiesIntro: 'More live websites from the studio, each one custom-made for its business.' },
  { slug: 'quote', name: 'Quote', full: 'Written quote + agreement', nick: 'Everything In Writing',
    headline: ['A WRITTEN', 'QUOTE', 'AND A CLEAR', 'AGREEMENT', 'ON PAPER'],
    aboutHead: 'NOTHING IS LEFT TO MEMORY',
    about: ['Once you like the sample, the quote comes in writing and the work is agreed on paper.',
            'Two of the four documents belong to this step: the Project Brief & Proposal Acceptance, and the Sales Agreement / Service Agreement.'],
    stops: ['Project brief', 'Proposal acceptance', 'Written quote', 'Service agreement', 'Build begins'],
    storiesIntro: 'Live websites from the studio. Different businesses, different designs.',
    papersTitle: 'The paperwork', papersLabel: 'Document',
    papers: [
      { name: 'Project Brief & Proposal Acceptance', text: 'Document 1 of 4. What will be built, written down and accepted before the build begins.' },
      { name: 'Sales Agreement / Service Agreement', text: 'Document 2 of 4. The agreement between you and the studio for the work.' }
    ] },
  { slug: 'build', name: 'Build', full: 'Mobile-first build', nick: 'Phone Comes First',
    headline: ['BUILT', 'FOR THE', 'PHONE FIRST', 'THEN EVERY', 'SCREEN'],
    aboutHead: 'MOBILE-FIRST, RESPONSIVE, CUSTOM-MADE',
    about: ['The build starts on the phone and grows outward, so the site works on every screen.',
            'Each website is custom-made for the business: interactive, design-led and responsive.'],
    stops: ['Mobile-first', 'Responsive', 'Custom-made', 'Design-led', 'Interactive'],
    storiesIntro: 'Live websites from the studio. Open them on your phone, too.' },
  { slug: 'approval', name: 'Approval', full: 'Approval with revision rounds', nick: 'Your Say',
    headline: ['YOU REVIEW', 'WE REVISE', 'YOU APPROVE', 'THEN IT', 'GOES LIVE'],
    aboutHead: 'REVISION ROUNDS ARE PART OF THE PACKAGE',
    about: ['The site goes live only after you approve it, and revision rounds are built into every package.',
            'Basic includes 1 revision. Advance includes 2 revisions.'],
    stops: ['You review', 'Revision round', 'You review again', 'Final changes', 'You approve'],
    storiesIntro: 'Live websites from the studio. Each one went through this same road.' },
  { slug: 'go-live', name: 'Go-Live', full: 'Invoice + go-live', nick: 'Launch Day',
    headline: ['AN ITEMISED', 'INVOICE', 'AND THEN', 'THE SITE', 'GOES LIVE'],
    aboutHead: 'CLEAR INVOICE. YOUR DOMAIN. LIVE SITE.',
    about: ['The invoice is itemised and split in two: 50% advance and 50% balance.',
            'The domain is registered in your name, at actual cost. In India, payment is by bank transfer or UPI.'],
    stops: ['Itemised invoice', '50% advance', '50% balance', 'Domain in your name', 'Go-live'],
    storiesIntro: 'Live websites from the studio. Every link here opens a real, working site.',
    papersTitle: 'The paperwork', papersLabel: 'Document',
    papers: [
      { name: 'Invoice', text: 'Document 3 of 4. Itemised, 50% advance and 50% balance.' }
    ] },
  { slug: 'handover', name: 'Handover', full: 'Handover', nick: 'It Is Yours',
    headline: ['FILES', 'ACCESS', 'AND DOMAIN', 'ALL IN', 'YOUR NAME'],
    aboutHead: 'THE WEBSITE BECOMES FULLY YOURS',
    about: ['At handover you receive the files and the access, with the domain in your name.',
            'It is recorded in the Transfer Document, and 7-day support follows the handover.'],
    stops: ['Files', 'Access', 'Domain in your name', 'Transfer document', '7-day support'],
    storiesIntro: 'Live websites from the studio. Built, approved and handed over.',
    papersTitle: 'The paperwork', papersLabel: 'Document',
    papers: [
      { name: 'Transfer Document / Handover', text: 'Document 4 of 4. Files, access, domain in the client\u2019s name and 7-day support.' }
    ] },
  { slug: 'after-care', name: 'After-Care', full: 'Optional after-care', nick: 'Only If You Want It',
    headline: ['AFTER', 'LAUNCH', 'CARE IS', 'THERE IF', 'YOU WANT IT'],
    aboutHead: 'AN OPTIONAL CARE PLAN, SEPARATE FROM THE BUILD',
    about: ['After-care is optional and separate from the build price. The amount is quoted for each client.',
            'It covers edits, maintenance, SEO, hosting, and domain control and management.'],
    stops: ['Edits', 'Maintenance', 'SEO', 'Hosting', 'Domain management'],
    storiesIntro: 'The last set of live websites from the studio.',
    papersTitle: 'The care plan', papersLabel: 'Covers',
    papers: [
      { name: 'Edits & maintenance', text: 'Changes to the site after launch, and keeping it running.' },
      { name: 'SEO', text: 'Search engine optimisation is part of the care plan.' },
      { name: 'Hosting & domain', text: 'Hosting, and domain control and management.' }
    ] }
];
