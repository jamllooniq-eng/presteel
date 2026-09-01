import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { RolemallProduct, RolemallCategory, PolicyType, OrderResult, OrderDetails, SSRRoute, SSRData } from './types';
import { parseRoute } from './routing';
import { FunnelLandingPage } from './components/product/FunnelLandingPage';
import { TopLoadingBar } from './components/TopLoadingBar';
import { initMetaPixel, trackViewContent } from './lib/meta-pixel.client';
import { updatePageSEO, injectProductJsonLd } from './lib/seo';

// Code-split non-critical and deferred views to ensure minimum initial JS bundle for product page
const LazyHomeView = lazy(() =>
  import('./components/home/HomeView').then((m) => ({ default: m.HomeView }))
);
const LazySuccessView = lazy(() =>
  import('./components/order/SuccessView').then((m) => ({ default: m.SuccessView }))
);
const LazyNotFoundView = lazy(() =>
  import('./components/NotFoundView').then((m) => ({ default: m.NotFoundView }))
);
const LazyProductUnavailableView = lazy(() =>
  import('./components/ProductUnavailableView').then((m) => ({ default: m.ProductUnavailableView }))
);
const LazyPolicyModal = lazy(() =>
  import('./components/policy/PolicyModal').then((m) => ({ default: m.PolicyModal }))
);

interface AppProps {
  ssrRoute?: SSRRoute;
  ssrData?: SSRData;
  HomeViewSync?: React.ComponentType<any>;
}

export const App: React.FC<AppProps> = ({ ssrRoute, ssrData, HomeViewSync }) => {
  const [categories, setCategories] = useState<RolemallCategory[]>(() => ssrData?.categories || []);
  const [products, setProducts] = useState<RolemallProduct[]>(() => ssrData?.products || []);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(() => !ssrData?.products || ssrData.products.length === 0);
  const [page, setPage] = useState<number>(() => ssrData?.page || 1);
  const [hasMore, setHasMore] = useState<boolean>(() => Boolean(ssrData?.hasMore));
  const [selectedCategory, setSelectedCategory] = useState<string>(() => ssrData?.selectedCategory || '');
  const [searchQuery, setSearchQuery] = useState<string>(() => ssrData?.searchQuery || '');

  const [selectedProduct, setSelectedProduct] = useState<RolemallProduct | null>(() => ssrData?.selectedProduct || null);
  const [loadingProductDetails, setLoadingProductDetails] = useState<boolean>(false);
  const [isUnavailable, setIsUnavailable] = useState<boolean>(() => ssrRoute?.view === 'unavailable');
  const [notFoundState, setNotFoundState] = useState<{ active: boolean; type: 'product' | 'page' }>(() => {
    if (ssrRoute?.view === '404') {
      return { active: true, type: ssrRoute.productId ? 'product' : 'page' };
    }
    return { active: false, type: 'page' };
  });

  const [currentOrderId, setCurrentOrderId] = useState<string | null>(() => ssrRoute?.orderId || null);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(() => ssrData?.selectedOrder || null);
  const [loadingOrder, setLoadingOrder] = useState<boolean>(false);

  const [activePolicy, setActivePolicy] = useState<PolicyType | null>(null);

  // Ref to skip duplicate initial client fetch if already supplied by SSR
  const isFirstMount = useRef(true);

  // Centralized instant scroll to top on any view, product, route, or filter navigation
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [
    selectedProduct?.id,
    notFoundState.active,
    notFoundState.type,
    isUnavailable,
    currentOrderId,
    selectedCategory,
    searchQuery,
    page,
  ]);

  // Initialize Meta Pixel on client load
  useEffect(() => {
    initMetaPixel();
  }, []);

  // Fetch Categories on client if not provided by SSR (and ONLY if not in a product view or thank-you view)
  useEffect(() => {
    if (selectedProduct || currentOrderId) return;
    if (categories.length > 0) return;

    async function loadCategories() {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    loadCategories();
  }, [categories.length, selectedProduct, currentOrderId]);

  // Fetch Products on filter / pagination changes
  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '24');
      if (selectedCategory) params.set('category', selectedCategory);
      if (searchQuery) params.set('q', searchQuery);

      const res = await fetch(`/api/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        setHasMore(Boolean(data.hasMore));
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [page, selectedCategory, searchQuery]);

  // Only trigger loadProducts on client interactions (skipping initial mount if SSR supplied data or if in product view)
  useEffect(() => {
    if (selectedProduct || currentOrderId) {
      return;
    }
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (products.length > 0) {
        return;
      }
    }
    loadProducts();
  }, [loadProducts, selectedProduct, currentOrderId, products.length]);

  const fetchAndSetOrder = useCallback(async (orderId: string) => {
    setLoadingOrder(true);
    try {
      const res = await fetch(`/api/order-details/${encodeURIComponent(orderId)}`);
      if (res.ok) {
        const orderData: OrderDetails = await res.json();
        if (orderData && orderData.orderId) {
          setSelectedOrder(orderData);
          setCurrentOrderId(orderId);
          setSelectedProduct(null);
          setNotFoundState({ active: false, type: 'page' });
          setIsUnavailable(false);
          return;
        }
      }
      setSelectedOrder(null);
      setCurrentOrderId(orderId);
      setSelectedProduct(null);
      setNotFoundState({ active: false, type: 'page' });
      setIsUnavailable(false);
    } catch (err) {
      console.error('Failed to fetch order details:', err);
      setSelectedOrder(null);
      setCurrentOrderId(orderId);
    } finally {
      setLoadingOrder(false);
    }
  }, []);

  // Handle client-side browser popstate & initial URL synchronization
  useEffect(() => {
    const handleUrlChange = async () => {
      const currentPath = window.location.pathname;
      const currentSearch = window.location.search;
      const parsed = parseRoute(currentPath, currentSearch);

      if (parsed.view === 'thank-you' && parsed.orderId) {
        setSelectedProduct(null);
        setNotFoundState({ active: false, type: 'page' });
        setIsUnavailable(false);
        if (!selectedOrder || selectedOrder.orderId !== parsed.orderId) {
          fetchAndSetOrder(parsed.orderId);
        } else {
          setCurrentOrderId(parsed.orderId);
        }
      } else if (parsed.view === 'product' && parsed.productId) {
        setCurrentOrderId(null);
        setSelectedOrder(null);
        if (!selectedProduct || String(selectedProduct.id) !== String(parsed.productId)) {
          fetchAndSetProduct(parsed.productId, false);
        }
      } else if (parsed.view === 'home') {
        setSelectedProduct(null);
        setCurrentOrderId(null);
        setSelectedOrder(null);
        setNotFoundState({ active: false, type: 'page' });
        setIsUnavailable(false);
        setSelectedCategory(parsed.category || '');
        setSearchQuery(parsed.search || '');
        setPage(parsed.page || 1);
      } else if (parsed.view === '404') {
        setSelectedProduct(null);
        setCurrentOrderId(null);
        setSelectedOrder(null);
        setIsUnavailable(false);
        setNotFoundState({ active: true, type: 'page' });
        updatePageSEO('الصفحة غير موجودة | برستيل');
      } else if (parsed.view === 'unavailable') {
        setSelectedProduct(null);
        setCurrentOrderId(null);
        setSelectedOrder(null);
        setNotFoundState({ active: false, type: 'page' });
        setIsUnavailable(true);
        updatePageSEO('تعذّر تحميل المنتج مؤقتاً | برستيل');
      } else {
        setSelectedProduct(null);
        setCurrentOrderId(null);
        setSelectedOrder(null);
        setNotFoundState({ active: false, type: 'page' });
        setIsUnavailable(false);
      }
    };

    window.addEventListener('popstate', handleUrlChange);

    // Initial check on mount if entering directly on client via CSR without SSR prefill
    const initPath = window.location.pathname;
    const initParsed = parseRoute(initPath, window.location.search);
    if (initParsed.view === 'thank-you' && initParsed.orderId && !selectedOrder) {
      fetchAndSetOrder(initParsed.orderId);
    }

    // Also support legacy hash redirects (e.g. bookmarks with #product-123)
    if (window.location.hash.startsWith('#product-')) {
      const pId = window.location.hash.replace('#product-', '');
      if (pId) {
        window.history.replaceState(null, '', `/product/${pId}`);
        fetchAndSetProduct(pId, false);
      }
    }

    return () => window.removeEventListener('popstate', handleUrlChange);
  }, [selectedProduct, selectedOrder, fetchAndSetOrder]);

  const fetchAndSetProduct = async (productId: string | number, pushHistory: boolean = true) => {
    setLoadingProductDetails(true);
    try {
      if (pushHistory && typeof window !== 'undefined') {
        window.history.pushState(null, '', `/product/${productId}`);
      }

      const res = await fetch(`/api/product-details?id=${encodeURIComponent(String(productId))}`);
      if (res.ok) {
        const prod = await res.json();
        if (prod && prod.id) {
          setSelectedProduct(prod);
          setNotFoundState({ active: false, type: 'product' });
          setIsUnavailable(false);
          setCurrentOrderId(null);
          setSelectedOrder(null);

          // Update Client SEO & JSON-LD
          updatePageSEO(prod.title, prod.description, prod.image);
          injectProductJsonLd(prod);

          // Track Meta ViewContent
          trackViewContent({
            id: prod.id,
            title: prod.title,
            price: prod.price,
          });
          return;
        }
      }

      // If explicitly 404 Not Found from supplier catalog
      if (res.status === 404) {
        setSelectedProduct(null);
        setCurrentOrderId(null);
        setSelectedOrder(null);
        setIsUnavailable(false);
        setNotFoundState({ active: true, type: 'product' });
        updatePageSEO('المنتج غير موجود | برستيل');
        return;
      }

      // If temporary 503 / timeout / network failure
      setSelectedProduct(null);
      setCurrentOrderId(null);
      setSelectedOrder(null);
      setNotFoundState({ active: false, type: 'product' });
      setIsUnavailable(true);
      updatePageSEO('تعذّر تحميل المنتج مؤقتاً | برستيل');
    } catch (err) {
      console.error('Failed to fetch product details:', err);
      setSelectedProduct(null);
      setCurrentOrderId(null);
      setSelectedOrder(null);
      setNotFoundState({ active: false, type: 'product' });
      setIsUnavailable(true);
      updatePageSEO('تعذّر تحميل المنتج مؤقتاً | برستيل');
    } finally {
      setLoadingProductDetails(false);
    }
  };

  const handleSelectProduct = (product: RolemallProduct) => {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/product/${product.id}`);
    }
    setSelectedProduct(product);
    setNotFoundState({ active: false, type: 'product' });
    setIsUnavailable(false);
    setCurrentOrderId(null);
    setSelectedOrder(null);

    // Client SEO & Pixel Tracking
    updatePageSEO(product.title, product.description, product.image);
    injectProductJsonLd(product);
    trackViewContent({
      id: product.id,
      title: product.title,
      price: product.price,
    });
  };

  const handleBackToHome = () => {
    setSelectedProduct(null);
    setCurrentOrderId(null);
    setSelectedOrder(null);
    setNotFoundState({ active: false, type: 'page' });
    setIsUnavailable(false);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
    updatePageSEO('برستيل | PRESTEEL - متجر إلكتروني للأجهزة والمنتجات الحديثة');
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setPage(1);
    setSelectedProduct(null);
    setCurrentOrderId(null);
    setSelectedOrder(null);
    setNotFoundState({ active: false, type: 'page' });
    setIsUnavailable(false);
    if (typeof window !== 'undefined') {
      const newUrl = q ? `/?q=${encodeURIComponent(q)}` : '/';
      window.history.pushState(null, '', newUrl);
    }
  };

  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    setSearchQuery('');
    setPage(1);
    setSelectedProduct(null);
    setCurrentOrderId(null);
    setSelectedOrder(null);
    setNotFoundState({ active: false, type: 'page' });
    setIsUnavailable(false);
    if (typeof window !== 'undefined') {
      const newUrl = catId ? `/?category=${encodeURIComponent(catId)}` : '/';
      window.history.pushState(null, '', newUrl);
    }
  };

  const handleResetFilters = () => {
    setSelectedCategory('');
    setSearchQuery('');
    setPage(1);
    setCurrentOrderId(null);
    setSelectedOrder(null);
    setNotFoundState({ active: false, type: 'page' });
    setIsUnavailable(false);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/');
    }
  };

  const handleOrderSuccess = (
    result: OrderResult,
    orderDetails: OrderDetails
  ) => {
    const finalOrderId = result.orderId || orderDetails.orderId;
    if (finalOrderId) {
      const finalDetails: OrderDetails = {
        ...orderDetails,
        orderId: finalOrderId,
      };
      setSelectedOrder(finalDetails);
      setCurrentOrderId(finalOrderId);
      setSelectedProduct(null);
      if (typeof window !== 'undefined') {
        window.history.pushState(null, '', `/thank-you/${encodeURIComponent(finalOrderId)}`);
      }
    }
  };

  const selectedCategoryObj = categories.find(
    (c) => String(c.id) === selectedCategory || c.slug === selectedCategory
  );

  const ActiveHomeView = HomeViewSync || LazyHomeView;

  // Single composite trigger matching navigation dependencies
  const navTrigger = JSON.stringify([
    selectedProduct?.id,
    notFoundState.active,
    notFoundState.type,
    isUnavailable,
    currentOrderId,
    selectedCategory,
    searchQuery,
    page,
  ]);

  // VIEW 1: Standalone Thank You Screen (/thank-you/:orderId)
  if (currentOrderId || ssrRoute?.view === 'thank-you') {
    return (
      <div className="min-h-screen bg-bone text-ink font-['Cairo',sans-serif]">
        <TopLoadingBar trigger={navTrigger} />
        <Suspense fallback={null}>
          <LazySuccessView
            orderId={currentOrderId || selectedOrder?.orderId || undefined}
            orderDetails={selectedOrder}
            loading={loadingOrder}
            onContinueShopping={handleBackToHome}
          />
          {activePolicy && (
            <LazyPolicyModal
              type={activePolicy}
              onClose={() => setActivePolicy(null)}
            />
          )}
        </Suspense>
      </div>
    );
  }

  // VIEW 2.1: Temporarily Unavailable Screen
  if (isUnavailable) {
    return (
      <div className="min-h-screen bg-bone text-ink font-['Cairo',sans-serif]">
        <TopLoadingBar trigger={navTrigger} />
        <Suspense fallback={null}>
          <LazyProductUnavailableView
            onBackToHome={handleBackToHome}
            onOpenPolicy={(type) => setActivePolicy(type)}
          />
          {activePolicy && (
            <LazyPolicyModal
              type={activePolicy}
              onClose={() => setActivePolicy(null)}
            />
          )}
        </Suspense>
      </div>
    );
  }

  // VIEW 2.2: 404 Not Found Screen (for products or pages)
  if (notFoundState.active) {
    return (
      <div className="min-h-screen bg-bone text-ink font-['Cairo',sans-serif]">
        <TopLoadingBar trigger={navTrigger} />
        <Suspense fallback={null}>
          <LazyNotFoundView
            type={notFoundState.type}
            onBackToHome={handleBackToHome}
            onOpenPolicy={(type) => setActivePolicy(type)}
          />
          {activePolicy && (
            <LazyPolicyModal
              type={activePolicy}
              onClose={() => setActivePolicy(null)}
            />
          )}
        </Suspense>
      </div>
    );
  }

  // VIEW 3: High-Converting Funnel Landing Page (NO general store header or categories navbar)
  if (selectedProduct) {
    return (
      <div className="min-h-screen bg-bone text-ink font-['Cairo',sans-serif]">
        <TopLoadingBar trigger={navTrigger} />
        <FunnelLandingPage
          key={`funnel-prod-${selectedProduct.id}`}
          product={selectedProduct}
          allProducts={products}
          onBackToHome={handleBackToHome}
          onSelectProduct={handleSelectProduct}
          onOrderSuccess={handleOrderSuccess}
          onOpenPolicy={(type) => setActivePolicy(type)}
        />
        <Suspense fallback={null}>
          {activePolicy && (
            <LazyPolicyModal
              type={activePolicy}
              onClose={() => setActivePolicy(null)}
            />
          )}
        </Suspense>
      </div>
    );
  }

  // VIEW 4: Main Store Home (Header, Categories, Products, Trust, Footer)
  return (
    <>
      <TopLoadingBar trigger={navTrigger} />
      <Suspense fallback={null}>
        <ActiveHomeView
          categories={categories}
          products={products}
          loadingProducts={loadingProducts}
          page={page}
          hasMore={hasMore}
          selectedCategory={selectedCategory}
          selectedCategoryObj={selectedCategoryObj}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onSelectCategory={handleSelectCategory}
          onPageChange={(newPage: number) => setPage(newPage)}
          onSelectProduct={handleSelectProduct}
          onResetFilters={handleResetFilters}
          onResetToHome={handleBackToHome}
          onOpenPolicy={(type: PolicyType) => setActivePolicy(type)}
        />
        {activePolicy && (
          <LazyPolicyModal
            type={activePolicy}
            onClose={() => setActivePolicy(null)}
          />
        )}
      </Suspense>
    </>
  );
};

export default App;

