export const DEVELOPER = {
  name: 'Sithiswaran',
  role: 'Creator & Full-Stack Developer',
  education: 'B.E. Computer Science and Engineering, 2027',
  portfolioUrl: 'https://sithiswaran.github.io/software-developer-portfolio-website/',
  // Populate with verified profile URLs once provided; links render automatically when non-empty.
  githubUrl: '',
  linkedinUrl: '',
};

export function getDeveloperSocialLinks() {
  const links = [];
  if (DEVELOPER.githubUrl) {
    links.push({ id: 'github', label: 'GitHub', href: DEVELOPER.githubUrl });
  }
  if (DEVELOPER.linkedinUrl) {
    links.push({ id: 'linkedin', label: 'LinkedIn', href: DEVELOPER.linkedinUrl });
  }
  return links;
}
