import type { SiteContent } from '../schema';

/**
 * Editable content. In production this is replaced by a CMS response —
 * the shape is identical, so nothing downstream changes.
 */
export const siteContent: SiteContent = {
  brandName: 'MPE',
  brandFull: 'Modern Professional Company',

  nav: [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Projects', href: '/projects' },
    { label: 'Solutions', href: '/solutions' },
    { label: 'Partners', href: '/partners' },
    { label: 'Contact', href: '/contact' },
  ],

  contact: {
    phone: '+966 11 123 4567',
    email: 'info@mpe.sa',
    location: 'Riyadh, Kingdom of Saudi Arabia',
    whatsapp: 'https://wa.me/966111234567',
    meetingUrl: '/contact#book',
  },

  hero: {
    eyebrow: 'Modern Professional Company',
    headline: ['Engineering', 'Intelligent Spaces.'],
    paragraph:
      'MPE delivers AV Solutions, Smart Home Solutions, Control Systems, and Low Current Systems — from design to supply to build.',
    ctas: [
      { label: 'WhatsApp', href: 'https://wa.me/966111234567', emphasis: 'primary', external: true },
      { label: 'Book a Meeting', href: '/contact#book', emphasis: 'secondary' },
      { label: 'Request a Quote', href: '/contact#quote', emphasis: 'ghost' },
    ],
    media: {
      building: 'hero-building',
      city: 'hero-city',
    },
  },

  process: {
    eyebrow: 'The MPE Method',
    stages: [
      {
        id: 'design',
        label: 'Design',
        caption:
          'Engineering drawings, system schematics and acoustic modelling before a single cable is pulled.',
        keywords: ['Schematics', 'Load Study', 'Acoustics', 'Specification'],
      },
      {
        id: 'supply',
        label: 'Supply',
        caption:
          'Direct partnerships with the manufacturers we specify — sourced, staged and bench-tested.',
        keywords: ['Procurement', 'Staging', 'Bench Test', 'Logistics'],
      },
      {
        id: 'build',
        label: 'Build',
        caption:
          'Structured installation, dressed infrastructure and calibration to measured targets.',
        keywords: ['Containment', 'Termination', 'Calibration', 'Commissioning'],
      },
      {
        id: 'support',
        label: 'Support',
        caption:
          'Monitored systems, scheduled service and a team that answers long after handover.',
        keywords: ['Monitoring', 'Service', 'Training', 'Warranty'],
      },
    ],
    closing: {
      lead: 'We Do It From',
      emphasis: 'A to Z',
      trail: 'Design · Supply · Build · Support',
    },
    media: {
      blueprint: 'atoz-blueprint',
    },
  },

  services: {
    eyebrow: 'Services',
    title: 'Integrated. Intelligent. Complete.',
    intro:
      'End-to-end engineering solutions that connect technology, people, and spaces seamlessly.',
    items: [
      {
        id: 'av',
        index: '01',
        title: 'AV Solutions',
        summary:
          'Premium audio visual experiences designed for impact, clarity, and connection — from private cinema to boardroom.',
        capabilities: ['Cinema & Media Rooms', 'Boardroom AV', 'Distributed Audio', 'Video Walls'],
        image: 'service-av',
        href: '/services/av-solutions',
      },
      {
        id: 'smart-home',
        index: '02',
        title: 'Smart Home Solutions',
        summary:
          'Intelligent living with seamless automation, comfort, and absolute control across every room.',
        capabilities: ['Lighting Control', 'Climate', 'Shading', 'Scene Programming'],
        image: 'service-smart-home',
        href: '/services/smart-home',
      },
      {
        id: 'control',
        index: '03',
        title: 'Control Systems',
        summary:
          'Centralized control for lighting, climate, security, and AV — one interface, every subsystem.',
        /* No manufacturer names in a service list. MPE specifies across a dozen
           platforms, and naming two of them here reads as "we only do those" —
           the partner section is where brands belong. */
        capabilities: ['Luxury Automation', 'Touch Interfaces', 'Integration', 'Remote Access'],
        image: 'service-control',
        href: '/services/control-systems',
      },
      {
        id: 'low-current',
        index: '04',
        title: 'Low Current Systems',
        summary:
          'Reliable infrastructure that powers safety, communication, and performance across the building.',
        capabilities: ['Structured Cabling', 'CCTV & Access', 'Networking', 'Fire & Safety'],
        image: 'service-low-current',
        href: '/services/low-current',
      },
    ],
  },

  projects: [
    {
      id: 'private-residence',
      index: '01',
      title: 'Private Residence',
      category: 'Smart Home · AV',
      location: 'Riyadh, KSA',
      image: 'service-smart-home',
      href: '/projects/private-residence',
    },
    {
      id: 'corporate-hq',
      index: '02',
      title: 'Corporate Headquarters',
      category: 'Control · Low Current',
      location: 'Riyadh, KSA',
      image: 'service-control',
      href: '/projects/corporate-headquarters',
    },
    {
      id: 'luxury-hospitality',
      index: '03',
      title: 'Luxury Hospitality',
      category: 'AV · Automation',
      location: 'Jeddah, KSA',
      image: 'service-av',
      href: '/projects/luxury-hospitality',
    },
  ],

  brands: {
    eyebrow: 'Partners',
    title: 'The platforms we build on.',
    intro:
      'The manufacturers we specify, supply and commission — each one a system our engineers are trained on and support long after handover.',
    /*
     * Order is the composition — entries are dealt onto the rings in sequence.
     *
     * `logo` points at the output of scripts/import-brands.mjs. The paths are
     * wired ahead of the files on purpose: a logo that has not been imported yet
     * falls back to its `mark`, so supplying one is dropping a file into
     * incoming/brands/ and running the script — no code change. `mark` is the
     * two-letter stand-in that carries the node until then.
     */
    items: [
      { id: 'crestron', name: 'Crestron', mark: 'CR', logo: '/brands/crestron.png' },
      { id: 'control4', name: 'Control4', mark: 'C4', logo: '/brands/control4.png' },
      { id: 'knx', name: 'KNX', mark: 'KX', logo: '/brands/knx.png' },
      { id: 'abb', name: 'ABB', mark: 'AB', logo: '/brands/abb.png' },
      { id: 'mdt', name: 'MDT', mark: 'MD', logo: '/brands/mdt.png' },
      { id: 'biamp', name: 'Biamp', mark: 'BP', logo: '/brands/biamp.png' },
      { id: 'jbl', name: 'JBL', mark: 'JB', logo: '/brands/jbl.png' },
      { id: 'samsung', name: 'Samsung', mark: 'SM', logo: '/brands/samsung.png' },
      { id: 'lg', name: 'LG', mark: 'LG', logo: '/brands/lg.png' },
      { id: 'logitech', name: 'Logitech', mark: 'LT', logo: '/brands/logitech.png' },
      { id: 'yealink', name: 'Yealink', mark: 'YL', logo: '/brands/yealink.png' },
    ],
  },
};
