import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search, ShoppingBag, ShoppingCart } from 'lucide-react';
import { formatCurrency, PRODUCT_CATEGORIES, PET_TYPES, subscribeMarketplaceProducts } from '../services/productService';
import { EmptyState, PageHeader, PageLoading } from '../../../components/UI/AppUI';
import { FilterChips, RetryNotice } from '../../../components/UI/FeatureUI';
export default function CommerceMarketplace() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [petType, setPetType] = useState('all');
  const [sort, setSort] = useState('newest');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setLoading(true); setError('');
    return subscribeMarketplaceProducts(items => { setProducts(items); setLoading(false); }, () => { setError('The shop could not be loaded. Please try again.'); setLoading(false); });
  }, [attempt]);
  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();
    const nextProducts = products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesPetType = petType === "all" || product.petType?.includes("all") || product.petType?.includes(petType);
      const searchable = [product.title, product.description, product.vendorName, product.category, product.sku].join(" ").toLowerCase();
      return matchesCategory && matchesPetType && (!term || searchable.includes(term));
    });

    return nextProducts.sort((a, b) => {
      if (sort === "price_low") return Number(a.price || 0) - Number(b.price || 0);
      if (sort === "price_high") return Number(b.price || 0) - Number(a.price || 0);
      return (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0);
    });
  }, [category, petType, products, query, sort]);
  return <div className="app-page commerce-page"><PageHeader eyebrow="Everyday essentials, a little joy" title="Shop" description="Browse food, toys, grooming and care from the current catalog." action={<Link className="app-button app-button-secondary" to="/cart"><ShoppingCart size={18} />My cart</Link>} />
    <div className="feature-banner"><div><h2>For their kind of happy.</h2><p>A favourite toy. Their everyday essentials. Find what fits your pet, with current prices shown on every product.</p></div><ShoppingBag size={64} aria-hidden="true" /></div>
    <label className="feature-search"><Search size={20} aria-hidden="true" /><span className="sr-only">Search pet products</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products, categories or sellers…" /></label>
    <FilterChips label="Product categories" value={category} onChange={setCategory} options={['All', ...PRODUCT_CATEGORIES].map(value => ({value,label:value}))} />
    <div className="feature-toolbar"><FilterChips label="Shop pet type" value={petType} onChange={setPetType} options={PET_TYPES.map(item => ({value:item.id,label:item.label}))} /><label className="app-field">Sort products<select className="app-input" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest</option><option value="price_low">Price: low to high</option><option value="price_high">Price: high to low</option></select></label></div>
    {error && <RetryNotice onRetry={() => setAttempt(value => value + 1)}>{error}</RetryNotice>}
    {loading ? <PageLoading label="Loading the shop…" /> : !error && (!filteredProducts.length ? <section className="app-panel"><EmptyState icon={Package} title="No products in this selection" action={<button className="app-button app-button-secondary" onClick={() => { setQuery(''); setCategory('All'); setPetType('all'); }}>Clear filters</button>}>Try another category or check back as sellers update their listings.</EmptyState></section> : <><p className="app-caption mb-6" role="status">{filteredProducts.length} products</p><div className="feature-results shop-product-grid">{filteredProducts.map(product => <article key={product.id}>{product.images?.[0]?.url ? <img className="feature-card-image" src={product.images[0].url} alt={product.images[0].alt || product.title} loading="lazy" /> : <div className="feature-card-placeholder"><Package size={42} /></div>}<div className="feature-result-body"><p>{product.vendorName}</p><h2><Link to={`/products/${product.slug}`}>{product.title}</Link></h2><p className="shop-product-price">{formatCurrency(product.price)}</p><Link className="app-button app-button-secondary" to={`/products/${product.slug}`}>View product</Link></div></article>)}</div></>)}
    <div className="feature-toolbar feature-section"><Link className="app-text-button" to="/orders">My orders</Link><Link className="app-text-button" to="/vendor/register">Have a pet business? Sell on Pawppy</Link></div>
  </div>;
}
