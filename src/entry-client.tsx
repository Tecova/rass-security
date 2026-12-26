import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App';
import { BlogIndex, BlogPost } from './Blog';
import CareersPage from './CareersPage';
import './page.css';

// Each page arrives already rendered; React attaches the slider, menu and forms to it.
// <div id="root" data-page="…" data-slug="…"> says which page this is.
const root = document.getElementById('root')!;
const { page, slug = '' } = root.dataset;
const view = page === 'blog' ? <BlogIndex /> : page === 'post' ? <BlogPost slug={slug} /> : page === 'careers' ? <CareersPage /> : <App />;
hydrateRoot(root, <StrictMode>{view}</StrictMode>);
