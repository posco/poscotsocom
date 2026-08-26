/**
 * Site-wide settings. Edit this file to change your name, title, contact
 * details and the links shown in the header/footer.
 */
export const site = {
  url: 'https://www.poscotso.com',
  title: 'Posco Tso',
  description:
    'Fung Po (Posco) Tso — Professor in Computer Networks and Systems, Loughborough University. Programmable data planes, in-network computing, service chaining and edge intelligence.',

  author: {
    name: 'Fung Po (Posco) Tso',
    shortName: 'Posco Tso',
    /** Surnames used to highlight you in author lists (case-insensitive). */
    familyNames: ['Tso'],
    position: 'Professor in Computer Networks and Systems',
    department: 'Department of Computer Science',
    institution: 'Loughborough University',
    office: 'N.3.25, Haslegrave Building',
    email: 'p.tso@lboro.ac.uk',
    photo: '/profile.jpg',
  },

  /** Links shown on the home page and in the footer. Remove or add as you like. */
  links: [
    { label: 'Email', href: 'mailto:p.tso@lboro.ac.uk' },
    { label: 'GitHub', href: 'https://github.com/posco' },
    { label: 'X', href: 'https://x.com/fptso' },
    // { label: 'Google Scholar', href: 'https://scholar.google.com/citations?user=XXXX' },
    // { label: 'ORCID', href: 'https://orcid.org/0000-0000-0000-0000' },
    // { label: 'DBLP', href: 'https://dblp.org/pid/XXXX' },
  ],

  nav: [
    { label: 'About', href: '/' },
    { label: 'Publications', href: '/publications/' },
    { label: 'Projects', href: '/projects/' },
  ],
};
