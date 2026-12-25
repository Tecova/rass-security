// Blog pages: the list of posts (/blog/) and a single post (/blog/<post-name>/)
import Header from './components/Header';
import { Info, Footer } from './components/Contact';
import { Arrow, IconSprite, Icon, MoreArrow, WhatsAppIcon } from './components/ui';
import { site, img } from './lib/format';
import { posts, findPost, formatDate, readingTime, renderMarkdown } from './lib/blog';
import type { ReactNode } from 'react';
import type { Post } from './types';

function PageBanner({ label, title, crumb }: { label: string; title: string; crumb?: string }) {
  return (
    <section className="page-hero">
      <div className="container">
        <nav className="crumbs" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span>{crumb ? <><a href="/blog/">Blog</a><span>/</span><b>{crumb}</b></> : <b>Blog</b>}
        </nav>
        <h3>{label}</h3>
        <h1>{title}</h1>
      </div>
    </section>
  );
}

function Cover({ post, className }: { post: Post; className: string }) {
  return post.cover
    ? <img className={className} src={img(post.cover)} alt={post.cover_alt || ''} loading="lazy" />
    : <div className={`${className} no-img`} aria-hidden="true"><img src={img(site.company?.logo)} alt="" /></div>;
}

function Meta({ post }: { post: Post }) {
  return (
    <div className="post-meta">
      {post.date && <span><Icon name="clock" size={15} /> {formatDate(post.date)}</span>}
      <span>{readingTime(post.body)} min read</span>
      {post.author && <span>By {post.author}</span>}
    </div>
  );
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <IconSprite />
      <Header page="blog" />
      {children}
      <Info page="blog" />
      <Footer />
    </>
  );
}

export function BlogIndex() {
  return (
    <Layout>
      <PageBanner label="News & Security Tips" title="Our Blog" />
      <section className="blog-list layout_padding">
        <div className="container">
          {posts.length === 0 ? (
            <div className="blog-empty">
              <h2>Coming soon</h2>
              <p>We are preparing security tips and company news. Check back soon.</p>
              <a href="/#contact" className="btn">Contact Us <Arrow /></a>
            </div>
          ) : (
            <div className="post-grid">
              {posts.map(p => (
                <article className="post-card" key={p.slug}>
                  <a href={`/blog/${p.slug}/`} className="pc-img" tabIndex={-1} aria-hidden="true"><Cover post={p} className="pc-cover" /></a>
                  <div className="pc-body">
                    <Meta post={p} />
                    <h2><a href={`/blog/${p.slug}/`}>{p.title}</a></h2>
                    {p.summary && <p>{p.summary}</p>}
                    <a href={`/blog/${p.slug}/`} className="more">Read More <MoreArrow /></a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
}

export function BlogPost({ slug }: { slug: string }) {
  const post = findPost(slug);
  if (!post) return <BlogIndex />;
  const url = `${String(site.seo?.site_url || '').replace(/\/+$/, '')}/blog/${post.slug}/`;
  const share = `https://wa.me/?text=${encodeURIComponent(`${post.title} ${url}`)}`;
  const others = posts.filter(p => p.slug !== post.slug).slice(0, 3);
  return (
    <Layout>
      <PageBanner label="Blog" title={post.title || ''} crumb={post.title} />
      <section className="post layout_padding">
        <article className="container post-wrap">
          <Meta post={post} />
          {post.cover && <img className="post-cover" src={img(post.cover)} alt={post.cover_alt || ''} />}
          <div className="post-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
          <div className="post-actions">
            <a href="/blog/" className="more"><svg width="22" height="14"><use href="#i-arrow-l" /></svg> All posts</a>
            <a href={share} target="_blank" rel="noopener" className="btn" style={{ background: '#25d366' }}><WhatsAppIcon /> Share on WhatsApp</a>
          </div>
        </article>
        {others.length > 0 && (
          <div className="container more-posts">
            <h3>More from our blog</h3>
            <div className="post-grid">
              {others.map(p => (
                <article className="post-card" key={p.slug}>
                  <a href={`/blog/${p.slug}/`} className="pc-img" tabIndex={-1} aria-hidden="true"><Cover post={p} className="pc-cover" /></a>
                  <div className="pc-body"><Meta post={p} /><h2><a href={`/blog/${p.slug}/`}>{p.title}</a></h2></div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
      <section className="band">
        <div className="container">
          <div><h2>Need security advice?</h2><p>Talk to {site.company?.short_name} for a free site assessment and quote.</p></div>
          <a href="/#contact" className="btn">Get a Free Quote <Arrow /></a>
        </div>
      </section>
    </Layout>
  );
}
