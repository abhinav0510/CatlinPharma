import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

const CategoryPage = () => {
  const { slug } = useParams();
  
  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    const loadCategoryAndProducts = async () => {
      setLoading(true);
      setError(false);
      try {
        // Fetch categories to find the current one
        const catRes = await fetch('/api/categories');
        if (catRes.ok) {
          const cats = await catRes.json();
          const currentCat = cats.find(c => c.slug === slug);
          if (currentCat) {
            setCategory(currentCat);
          } else {
            setError(true);
            setLoading(false);
            return;
          }
        } else {
          setError(true);
        }

        // Fetch products for this category
        const prodRes = await fetch(`/api/products/category/${slug}`);
        if (prodRes.ok) {
          const data = await prodRes.json();
          setProducts(data.filter(p => p.isActive));
        }
      } catch (e) {
        console.error(e);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    
    loadCategoryAndProducts();
  }, [slug]);

  const openProductModal = (prod) => {
    setSelectedProduct(prod);
    setModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-[100px] flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="min-h-screen pt-[100px] flex justify-center items-center text-on-surface-variant text-xl font-body-lg">
        Category not found.
      </div>
    );
  }

  return (
    <>
      <main className="flex-grow pt-[100px] pb-xl px-margin-mobile md:px-margin-desktop max-w-[1440px] mx-auto w-full">
        {/* Page Header */}
        <div className="mb-xl text-center md:text-left mt-lg">
          <div className="inline-flex items-center justify-center bg-surface-container-low text-on-surface-variant px-4 py-1 rounded-full mb-4 border border-outline-variant/30">
            {category.icon ? (
              <img src={category.icon} alt={category.name} className="w-4 h-4 mr-2 object-contain" />
            ) : (
              <span className="material-symbols-outlined text-sm mr-2" data-icon="category">category</span>
            )}
            <span className="font-label-md text-label-md uppercase tracking-widest">Product Category: {category.name}</span>
          </div>
          <h1 className="font-display-lg-mobile md:font-display-lg text-display-lg-mobile md:text-display-lg text-primary mb-4">
            {category.headline || category.name}
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-3xl whitespace-pre-wrap">
            {category.description || `Browse our comprehensive range of ${category.name} products.`}
          </p>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="text-center py-20 text-on-surface-variant">
             <p className="text-lg">No products available in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {products.map(product => (
              <div key={product.id} className="glass-panel rounded-xl flex flex-col hover:-translate-y-1 transition-all duration-300 h-full overflow-hidden group cursor-pointer" onClick={() => openProductModal(product)}>
                <div className="w-full h-72 overflow-hidden bg-surface-container-lowest relative z-10">
                  {product.imageUrl ? (
                    <img 
                      src={`${product.imageUrl}`} 
                      alt={product.name} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary/30 text-[80px]">inventory_2</span>
                    </div>
                  )}
                </div>
                
                <div className="flex-grow p-md flex flex-col z-20 relative">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-headline-md text-headline-md text-primary">{product.name}</h3>
                    <span className="bg-secondary/10 text-secondary font-label-md text-label-md px-2 py-1 rounded-full whitespace-nowrap ml-2">Rx Only</span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-6 line-clamp-3">{product.description}</p>
                  
                  <div className="grid grid-cols-2 gap-sm mb-6 mt-auto">
                    <div>
                      <p className="font-caption text-caption text-outline mb-1 uppercase tracking-wider">Dosage Form</p>
                      <p className="font-body-md text-body-md font-medium text-on-surface">{category.name}</p>
                    </div>
                    <div>
                      <p className="font-caption text-caption text-outline mb-1 uppercase tracking-wider">Ingredients</p>
                      <p className="font-body-md text-body-md font-medium text-on-surface line-clamp-1">{product.ingredients || 'N/A'}</p>
                    </div>
                  </div>
                  
                  <button className="w-full py-3 px-6 rounded-lg bg-secondary text-on-secondary font-label-md text-label-md hover:bg-secondary/90 transition-colors flex items-center justify-center gap-2 mt-auto">
                    View Clinical Details
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal */}
      <div className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-opacity duration-300 ${modalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div onClick={() => setModalOpen(false)} className="absolute inset-0 bg-on-surface/20 backdrop-blur-sm"></div>
        
        <div className={`bg-white dark:bg-surface-container w-full max-w-2xl rounded-2xl relative z-10 overflow-hidden flex flex-col max-h-[795px] shadow-2xl transition-transform duration-300 ${modalOpen ? 'translate-y-0 scale-100' : 'translate-y-4 scale-95'}`}>
          {selectedProduct && (
            <>
              <div className="p-6 border-b border-surface-variant flex justify-between items-center bg-white/50">
                <div>
                  <h2 className="font-headline-md text-headline-md text-primary">{selectedProduct.name}</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">{selectedProduct.description}</p>
                </div>
                <button onClick={() => setModalOpen(false)} className="p-2 rounded-full hover:bg-black/5 transition-colors">
                  <span className="material-symbols-outlined text-outline">close</span>
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto font-body-md text-body-md">
                <div className="mb-6">
                  <h3 className="font-label-md text-label-md text-secondary uppercase tracking-widest mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">info</span> Detailed Description
                  </h3>
                  <p className="text-on-surface whitespace-pre-line">{selectedProduct.detailedDescription || 'No description available.'}</p>
                </div>
                <div className="mb-6">
                  <h3 className="font-label-md text-label-md text-secondary uppercase tracking-widest mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">warning</span> Side Effects & Contraindications
                  </h3>
                  <p className="text-on-surface whitespace-pre-line">{selectedProduct.sideEffects || 'None reported.'}</p>
                </div>
                <div className="mb-6">
                  <h3 className="font-label-md text-label-md text-secondary uppercase tracking-widest mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">ac_unit</span> Usage Instructions & Storage
                  </h3>
                  <p className="text-on-surface whitespace-pre-line">{selectedProduct.usageInstructions || 'Store in a cool, dry place.'}</p>
                </div>
              </div>
              
              <div className="p-6 bg-surface-container-low border-t border-surface-variant flex justify-end">
                <button onClick={() => setModalOpen(false)} className="px-6 py-2 rounded-lg border border-outline/30 font-label-md text-label-md text-on-surface hover:bg-black/5 transition-colors">
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default CategoryPage;
