const base = import.meta.env.BASE_URL;

export const email = 'rana.fathi.rana@gmail.com';
export const linkedin = 'https://www.linkedin.com/in/rana-fathi-059ba425a';
export const github = 'https://github.com/Rana-Fathi-M';

// `shot` is what stands in the sea in the 3D scene: a real screenshot where the
// homepage is public, a drawn poster where the product sits behind a login.
export const projects = [
  {
    name: 'Zenvyeg', kind: 'Fashion e-commerce', role: 'Frontend architecture and storefront',
    url: 'https://zenvyeg.com', shot: `${base}work/zenvy.webp`,
    text: 'A fashion store with dynamic product browsing and a secure checkout, structured so the path from first look to paid order stays short.',
  },
  {
    name: 'Salis Aqar', kind: 'Real estate platform', role: 'Frontend engineering',
    url: 'https://aqar.salis.app', shot: `${base}work/aqar.webp`, gated: true,
    text: 'Detailed property listings, advanced search filters and data-driven admin dashboards, with separate portals for businesses and for home seekers.',
  },
  {
    name: 'Salis Business', kind: 'Business operations', role: 'Product interface',
    url: 'https://business.salis.app', shot: `${base}work/business.webp`, gated: true,
    text: 'One place to run ventures, packages, subscriptions, outlets and workspace settings.',
  },
  {
    name: 'Lifeday', kind: 'Lifestyle services', role: 'Web platform',
    url: 'https://lifeday.salis.app', shot: `${base}work/lifeday.webp`, gated: true,
    text: 'Home services, automated booking, rapid grocery delivery and personal care, brought together in one place.',
  },
  {
    name: 'Salis Digital', kind: 'Company site and product hub', role: 'Architecture and landing page',
    url: 'https://salis.digital', shot: `${base}work/salis.webp`,
    text: 'The main digital home of Salis: a fast, interactive site that introduces its enterprise products and leads into each one.',
  },
  {
    name: 'Sada Health', kind: 'Healthcare application', role: 'Frontend and full-stack',
    url: 'https://sadahealth.salis.app', shot: `${base}work/sada.webp`, gated: true,
    text: 'Patient workflows built around data privacy, plus a dedicated maintenance platform behind the scenes.',
  },
  {
    name: 'Tatweer Pro', kind: 'Professional services', role: 'Web platform',
    url: 'https://tatweer.pro', shot: `${base}work/tatweer.webp`,
    text: 'A responsive services platform designed to make client onboarding simple and delivery dependable.',
  },
];

export const more = [
  ['Salis Employee', 'HR and attendance', 'https://employee.salis.app'],
  ['Salis Order', 'Ordering and point of sale', 'https://order.salis.app'],
  ['Salis Chat', 'Messaging', 'https://chat.salis.app'],
  ['Salis Siyana', 'Maintenance and field service', 'https://siyana.salis.app'],
];

export const craft = [
  {
    verb: 'Design', title: 'It starts as a drawing.',
    text: 'I work out the flow, the layout and the details before any code exists, so the hard questions get answered while they are still cheap.',
    skills: ['UI/UX design', 'Responsive layout', 'Web animation', 'Product thinking'],
  },
  {
    verb: 'Build', title: 'Then it goes up, piece by piece.',
    text: 'The person who drew the screen also writes it, along with the API and the database underneath. Nothing gets lost in a handoff.',
    skills: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'HTML5 and CSS3', 'Node.js', 'NestJS', 'REST APIs', 'Database design', 'Authentication'],
  },
  {
    verb: 'Ship', title: 'Then the light goes on.',
    text: 'Containers, clusters and cloud, so the product is live, stays up, and is ready for more people than it had yesterday.',
    skills: ['Docker', 'Kubernetes', 'AWS', 'Vercel', 'Render'],
  },
];

export const path = [
  {
    when: 'Jan 2023 to now', what: 'Salis Digital', role: 'Full-stack web developer',
    points: [
      'Develop and maintain full-stack web applications with React, Next.js, Node.js and NestJS.',
      'Design clean, responsive interfaces focused on performance and user experience.',
      'Build REST APIs, authentication flows and database-driven features.',
      'Deploy and manage applications with Docker, Kubernetes and cloud platforms.',
    ],
  },
  {
    when: 'Personal project', what: 'MartZone', role: 'E-commerce, end to end',
    points: [
      'NestJS backend with a responsive React and Tailwind CSS frontend.',
      'Cron jobs and background schedulers that keep the shop running.',
      'Real-time data and complex state handled with Redux.',
      'Payments and order management through secure API integration.',
    ],
  },
];
