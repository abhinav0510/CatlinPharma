import React, { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [media, setMedia] = useState([]);
  
  const [isEditing, setIsEditing] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [message, setMessage] = useState('');
  
  const initialForm = {
    id: null,
    name: '',
    category: { id: '' },
    description: '',
    detailedDescription: '',
    ingredients: '',
    usageInstructions: '',
    sideEffects: '',
    imageUrl: '',
    isActive: true,
    isFeatured: false
  };
  
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadProducts();
    loadCategories();
    loadMedia();
  }, []);

  const loadProducts = async () => {
    try {
      const res = await fetchApi('/api/products');
      if (res.ok) setProducts(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadCategories = async () => {
    try {
      const res = await fetchApi('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch (e) { console.error(e); }
  };

  const loadMedia = async () => {
    try {
      const res = await fetchApi('/api/media');
      if (res.ok) setMedia(await res.json());
    } catch (e) { console.error(e); }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'categoryId') {
      setFormData({ ...formData, category: { id: value } });
    } else {
      setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category.id) {
      alert("Please select a category");
      return;
    }
    
    const method = isEditing ? 'PUT' : 'POST';
    const url = isEditing ? `/api/products/${formData.id}` : '/api/products';
    
    try {
      const response = await fetchApi(url, {
        method,
        body: JSON.stringify(formData)
      });
      if (response.ok) {
        setMessage('Product saved successfully!');
        setFormData(initialForm);
        setIsEditing(false);
        loadProducts();
      } else {
        setMessage('Failed to save product.');
      }
    } catch (e) {
      console.error(e);
      setMessage('Error connecting to server.');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const handleEdit = (product) => {
    setFormData(product);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await fetchApi(`/api/products/${id}`, { method: 'DELETE' });
      loadProducts();
    } catch (e) { console.error(e); }
  };

  const selectImage = (url) => {
    setFormData({ ...formData, imageUrl: url });
    setShowMediaModal(false);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-headline-lg font-headline-lg text-primary mb-8">Manage Products</h1>
      
      {message && <div className="p-4 mb-6 rounded-lg bg-green-50 text-green-700 border border-green-200">{message}</div>}

      <div className="glass-panel bg-white p-6 rounded-2xl border border-outline-variant/30 shadow-sm mb-8">
        <h2 className="text-title-md font-bold text-primary mb-6">{isEditing ? 'Edit Product' : 'Add New Product'}</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-label-md mb-2">Product Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-label-md mb-2">Category</label>
              <select name="categoryId" value={formData.category?.id || ''} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none" required>
                <option value="">Select a category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            
            <div className="md:col-span-2 flex gap-4 items-center">
              <div className="flex-1">
                <label className="block text-sm font-label-md mb-2">Image URL</label>
                <div className="flex gap-2">
                  <input type="text" name="imageUrl" value={formData.imageUrl || ''} onChange={handleChange} className="flex-1 px-4 py-2 border rounded-lg bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary outline-none" placeholder="/uploads/..." readOnly />
                  <button type="button" onClick={() => setShowMediaModal(true)} className="bg-secondary text-white px-4 py-2 rounded-lg hover:bg-secondary/90 transition-colors">Browse Media</button>
                </div>
              </div>
              {formData.imageUrl && (
                <div className="w-16 h-16 rounded overflow-hidden border bg-white flex items-center justify-center">
                  <img src={`${formData.imageUrl}`} alt="Preview" className="w-full h-full object-contain p-1" />
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-label-md mb-2">Short Description</label>
              <textarea name="description" value={formData.description || ''} onChange={handleChange} rows="2" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-label-md mb-2">Detailed Description</label>
              <textarea name="detailedDescription" value={formData.detailedDescription || ''} onChange={handleChange} rows="4" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>

            <div>
              <label className="block text-sm font-label-md mb-2">Ingredients</label>
              <textarea name="ingredients" value={formData.ingredients || ''} onChange={handleChange} rows="3" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>
            
            <div>
              <label className="block text-sm font-label-md mb-2">Usage Instructions</label>
              <textarea name="usageInstructions" value={formData.usageInstructions || ''} onChange={handleChange} rows="3" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-sm font-label-md mb-2">Side Effects</label>
              <textarea name="sideEffects" value={formData.sideEffects || ''} onChange={handleChange} rows="2" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary outline-none"></textarea>
            </div>

            <div className="flex gap-6">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} className="w-4 h-4 text-primary rounded" />
                <span className="text-sm font-medium group-hover:text-primary transition-colors">Active (Visible)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleChange} className="w-4 h-4 text-primary rounded" />
                <span className="text-sm font-medium group-hover:text-primary transition-colors">Featured Product</span>
              </label>
            </div>
          </div>
          
          <div className="flex gap-3 pt-6 border-t border-outline-variant/30">
            <button type="submit" className="bg-primary text-white px-8 py-2 rounded-lg hover:bg-primary/90 transition-colors font-label-md">{isEditing ? 'Update Product' : 'Save Product'}</button>
            {isEditing && (
              <button type="button" onClick={() => { setIsEditing(false); setFormData(initialForm); }} className="bg-surface-container text-on-surface px-6 py-2 rounded-lg hover:bg-surface-container-high transition-colors font-label-md">Cancel</button>
            )}
          </div>
        </form>
      </div>

      <div className="glass-panel bg-white rounded-2xl border border-outline-variant/30 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-surface border-b border-outline-variant/30 text-on-surface-variant text-sm font-label-md">
              <th className="py-4 px-6">Image</th>
              <th className="py-4 px-6">Product Name</th>
              <th className="py-4 px-6">Category</th>
              <th className="py-4 px-6 text-center">Status</th>
              <th className="py-4 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} className="border-b border-outline-variant/10 hover:bg-surface-container-lowest transition-colors group">
                <td className="py-3 px-6">
                  <div className="w-12 h-12 rounded overflow-hidden bg-white border border-outline-variant/30 flex items-center justify-center">
                    {p.imageUrl ? <img src={`${p.imageUrl}`} className="w-full h-full object-contain p-1" /> : <span className="material-symbols-outlined text-on-surface-variant">image</span>}
                  </div>
                </td>
                <td className="py-3 px-6 font-medium text-on-surface">{p.name}</td>
                <td className="py-3 px-6 text-on-surface-variant">{p.category?.name}</td>
                <td className="py-3 px-6 text-center">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{p.isActive ? 'Active' : 'Hidden'}</span>
                </td>
                <td className="py-3 px-6 text-right space-x-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleEdit(p)} className="text-secondary hover:text-secondary/80 text-sm font-medium">Edit</button>
                  <button onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-600 text-sm font-medium">Delete</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan="5" className="py-12 text-center text-on-surface-variant">No products found. Add your first product above.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Media Selection Modal */}
      {showMediaModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface rounded-t-2xl">
              <h2 className="text-title-lg font-bold text-primary">Select Image from Media Library</h2>
              <button onClick={() => setShowMediaModal(false)} className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container"><span className="material-symbols-outlined block">close</span></button>
            </div>
            
            <div className="p-4 border-b border-outline-variant/30 bg-surface-container-lowest">
              <label className="bg-primary text-white px-4 py-2 rounded-lg cursor-pointer hover:bg-primary/90 transition-colors inline-flex items-center gap-2 font-label-md">
                <span className="material-symbols-outlined">upload</span>
                Upload New Image
                <input type="file" multiple={false} accept="image/*" className="hidden" onChange={async (e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append('file', file);
                  try {
                    const response = await fetchApi('/api/media/upload', {
                      method: 'POST',
                      body: formData,
                    });
                    if (response.ok) {
                      loadMedia(); // refresh the list
                    }
                  } catch (err) {
                    console.error('Upload failed', err);
                  }
                }} />
              </label>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {media.filter(m => m.fileType.startsWith('image/')).map(m => (
                  <div key={m.id} onClick={() => selectImage(m.fileUrl)} className="cursor-pointer border-2 border-transparent hover:border-primary rounded-lg overflow-hidden group relative shadow-sm">
                    <div className="h-32 bg-surface-container">
                      <img src={`${m.fileUrl}`} className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute inset-0 bg-primary/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="bg-white text-primary px-4 py-1 rounded-full font-medium text-sm shadow-sm">Select</span>
                    </div>
                  </div>
                ))}
                {media.length === 0 && <p className="col-span-full text-center py-12 text-on-surface-variant font-body-lg">No images found. You can upload a new image above.</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
