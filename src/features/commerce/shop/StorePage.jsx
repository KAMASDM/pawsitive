import { PageHeader } from '../../../components/UI/AppUI';
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Package, ShieldCheck, Store, Truck } from "lucide-react";
import { formatCurrency, getVendorByStoreSlug, subscribeStoreProductsByVendor } from "../services/productService";

const StorePage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe = () => {};
    setLoading(true);
    getVendorByStoreSlug(slug).then((nextVendor) => {
      setVendor(nextVendor);
      if (!nextVendor) {
        setLoading(false);
        return;
      }
      document.title = `${nextVendor.store?.storeName || nextVendor.businessName} | Pawppy Store`;
      unsubscribe = subscribeStoreProductsByVendor(nextVendor.id, (items) => {
        setProducts(items);
        setLoading(false);
      });
    });
    return () => unsubscribe();
  }, [slug]);

  if (loading) return <div className="min-h-screen bg-[var(--app-bg)] p-4"><div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-white" /></div>;
  if (!vendor) return <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] p-4"><div className="rounded-3xl bg-white p-8 text-center"><Store className="mx-auto h-12 w-12 text-violet-300" /><p className="mt-3 font-black">Store not found</p><Link to="/shop" className="mt-5 inline-flex rounded-full bg-[var(--app-accent-hover)] px-5 py-3 text-sm font-black text-white">Browse shop</Link></div></div>;

  const store = vendor.store || {};

  return (
    <div className="min-h-screen bg-[var(--app-bg)] pb-28">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"><PageHeader eyebrow="Pawppy approved seller" icon={Store} title={store.storeName || vendor.businessName} description={store.tagline || store.description || vendor.description}>
        {store.bannerUrl && <img src={store.bannerUrl} alt="" className="w-full h-32 sm:h-44 object-cover rounded-2xl mb-4" />}
        <div className="flex flex-wrap items-center gap-4">{store.logoUrl && <img src={store.logoUrl} alt={store.storeName} className="h-16 w-16 rounded-2xl object-cover" />}<p className="flex items-center gap-2 text-sm text-violet-700"><Truck className="h-4 w-4" />{store.shippingSettings?.deliveryEstimate || '2-5 business days'}</p></div>
      </PageHeader></div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <button key={product.id} onClick={() => navigate(`/products/${product.slug}`)} className="overflow-hidden rounded-2xl border border-violet-100 bg-white text-left shadow-sm">
              <div className="aspect-square bg-violet-50">
                {product.images?.[0]?.url ? <img src={product.images[0].url} alt={product.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-violet-300"><Package className="h-10 w-10" /></div>}
              </div>
              <div className="p-3">
                <h2 className="min-h-[40px] text-sm font-black leading-5 text-slate-950 line-clamp-2">{product.title}</h2>
                <p className="mt-2 font-black text-[var(--app-accent-hover)]">{formatCurrency(product.price)}</p>
              </div>
            </button>
          ))}
        </div>
        {products.length === 0 && <div className="rounded-3xl bg-white p-10 text-center font-black text-slate-600">No active products yet.</div>}
      </div>
    </div>
  );
};

export default StorePage;
