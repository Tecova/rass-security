// Shape of content/site.json (edited in the admin editor at /admin/cms).
// Every field is optional so a missing value never breaks the build.

export interface Slide {
  eyebrow?: string;
  title?: string;
  text?: string;
  button_label?: string;
  button_link?: string;
  image?: string;
  image_position?: string;
  layout?: 'framed' | 'background' | string;
}

export interface SiteContent {
  company?: { short_name?: string; full_name?: string; logo?: string };
  seo?: { site_url?: string; title?: string; description?: string; share_image?: string; google_verification?: string };
  contact?: {
    call?: string; whatsapp?: string; whatsapp_message?: string; email?: string;
    address?: string; po_box?: string; office_hours?: string; hours_note?: string;
    map_search?: string; google_maps_url?: string; google_review_url?: string;
    form_heading?: string; form_background?: string; form_background_position?: string;
    directions?: string;
  };
  social?: Record<string, string | undefined>;
  hero?: { side_text?: string; slides?: Slide[] };
  stats?: { value?: string; suffix?: string; label?: string }[];
  about?: {
    label?: string; heading?: string; text?: string; image?: string; image_alt?: string; image_position?: string;
    checks?: string[]; mission?: string; vision?: string;
  };
  services?: {
    label?: string; heading?: string;
    tiles?: { label?: string; image?: string; image_position?: string; size?: string }[];
    items?: { title?: string; icon?: string; points?: string[] }[];
    cta_title?: string; cta_text?: string;
  };
  team?: { label?: string; heading?: string; members?: { title?: string; image?: string; image_position?: string }[] };
  why?: { label?: string; heading?: string; items?: { title?: string; text?: string }[] };
  steps?: { label?: string; heading?: string; items?: { title?: string; text?: string }[] };
  stories?: {
    label?: string; heading?: string; image?: string; image_position?: string; note?: string;
    items?: { quote?: string; name?: string; place?: string }[];
  };
  industries?: { label?: string; heading?: string; items?: { icon?: string; name?: string }[] };
  coverage?: { label?: string; heading?: string; text?: string; towns?: { name?: string; badge?: string }[] };
  band?: { heading?: string; text?: string };
  careers?: {
    label?: string; heading?: string; text?: string; warning?: string; jobs?: { title?: string; details?: string }[];
    apply_heading?: string; apply_text?: string;
  };
  clients?: { label?: string; heading?: string; text?: string; items?: { name?: string; logo?: string; url?: string }[] };
  faq?: { label?: string; heading?: string; items?: { question?: string; answer?: string }[] };
  footer?: { about_text?: string };
  privacy?: { last_updated?: string; retention_months?: string; extra_note?: string };
}

// One blog post: a JSON file in content/blog/ (the file name is the web address, e.g. /blog/my-post/)
export interface Post {
  slug: string;
  title?: string;
  date?: string;          // YYYY-MM-DD
  author?: string;
  summary?: string;
  cover?: string;
  cover_alt?: string;
  published?: boolean;
  body?: string;          // Markdown
}
