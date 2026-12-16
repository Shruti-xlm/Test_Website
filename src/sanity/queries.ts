export const SITE_SETTINGS_QUERY = `*[_id == "siteSettings"][0]{
  siteName,
  logo{
    ...,
    alt
  },
  announcement{text, href, show},
  navbar[]{label, href, isButton},
  footer{
    tagline,
    copyright,
    columns[]{heading, links[]{label, href}},
    social[]{platform, url}
  },
  offices[]{name, address, phone},
  seo{title, description}
}`;

export const ALL_SECTIONS_QUERY = `*[_type == "section"]{
  _id,
  _type,
  title,
  kind,
  roles,
  interests,
  industries,
  isDefault,
  priority,
  heading,
  subheading,
  image,
  ctaPrimary,
  ctaSecondary,
  steps[]{number, title, description, badge},
  roiTabs[]{
    tabLabel,
    headlineStat,
    before[]{label, detail},
    after[]{label, detail},
    roles,
    interests,
    industries
  },
  stats[]{value, label},
  logos,
  testimonials[]{quote, name, title, company},
  articles[]{category, title, excerpt, href},
  faqs[]{question, answer}
}`;

export const ALL_PRODUCTS_QUERY = `*[_type == "product"] | order(priority desc){
  _id,
  _type,
  name,
  code,
  icon,
  shortValue,
  bullets,
  roles,
  interests,
  industries,
  priority,
  isDefault
}`;

export const QUESTIONS_QUERY = `*[_type == "question"] | order(order asc){
  _id,
  _type,
  order,
  key,
  text,
  type,
  required,
  options[]{label, value}
}`;