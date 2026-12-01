import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { backendUrl, currency } from '../App';
import { toast } from 'react-toastify';
import ImageUploadSlot from '../components/ImageUploadSlot';

const Edit = ({ token }) => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Men');
  const [subCategory, setSubCategory] = useState('Topwear');
  const [sizes, setSizes] = useState([]);
  const [bestseller, setBestseller] = useState(false);
  const [replacementImages, setReplacementImages] = useState([null, null, null, null]);
  const [removedImageIndexes, setRemovedImageIndexes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await axios.post(
          backendUrl + '/api/product/single',
          { productId },
          { headers: { token } }
        );

        if (!response.data.success || !response.data.product) {
          throw new Error(response.data.message || 'Unable to load product');
        }

        if (cancelled) return;
        const currentProduct = response.data.product;
        setProduct(currentProduct);
        setName(currentProduct.name || '');
        setDescription(currentProduct.description || '');
        setPrice(String(currentProduct.price ?? ''));
        setCategory(currentProduct.category || 'Men');
        setSubCategory(currentProduct.subCategory || 'Topwear');
        setSizes(Array.isArray(currentProduct.sizes) ? currentProduct.sizes : []);
        setBestseller(Boolean(currentProduct.bestseller));
        setReplacementImages([null, null, null, null]);
        setRemovedImageIndexes([]);
      } catch (requestError) {
        if (!cancelled) {
          const message = requestError.response?.data?.message || requestError.message;
          setError(message || 'Unable to load product');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProduct();
    return () => {
      cancelled = true;
    };
  }, [productId, token]);

  const toggleSize = (size) => {
    setSizes((currentSizes) => (
      currentSizes.includes(size)
        ? currentSizes.filter((currentSize) => currentSize !== size)
        : [...currentSizes, size]
    ));
  };

  const setReplacementImage = (index, file) => {
    setReplacementImages((currentImages) => (
      currentImages.map((currentFile, currentIndex) => (
        currentIndex === index ? file : currentFile
      ))
    ));
    if (file) {
      setRemovedImageIndexes((currentIndexes) => (
        currentIndexes.filter((currentIndex) => currentIndex !== index)
      ));
    }
  };

  const removeImage = (index) => {
    setReplacementImage(index, null);
    if (product?.image?.[index]) {
      setRemovedImageIndexes((currentIndexes) => (
        currentIndexes.includes(index) ? currentIndexes : [...currentIndexes, index]
      ));
    }
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (saving || !product) return;

    const parsedPrice = Number(price);
    if (!name.trim() || !description.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      toast.error('Enter a name, description, and a valid positive price');
      return;
    }
    if (sizes.length === 0) {
      toast.error('Select at least one product size');
      return;
    }

    const originalImageCount = product.image?.length || 0;
    const removedCount = removedImageIndexes.filter((index) => !replacementImages[index]).length;
    const addedImageCount = replacementImages.reduce(
      (count, file, index) => (file && index >= originalImageCount ? count + 1 : count),
      0
    );
    if (originalImageCount - removedCount + addedImageCount === 0) {
      toast.error('Keep at least one product image');
      return;
    }

    const formData = new FormData();
    formData.append('id', product._id);
    formData.append('name', name.trim());
    formData.append('description', description.trim());
    formData.append('price', String(parsedPrice));
    formData.append('category', category);
    formData.append('subCategory', subCategory);
    formData.append('sizes', JSON.stringify(sizes));
    formData.append('bestseller', String(bestseller));
    if (removedImageIndexes.length > 0) {
      formData.append('removeImageIndexes', JSON.stringify(removedImageIndexes));
    }
    replacementImages.forEach((file, index) => {
      if (file) formData.append(`image${index + 1}`, file);
    });

    setSaving(true);
    setError('');
    try {
      const response = await axios.put(
        backendUrl + '/api/product/update',
        formData,
        { headers: { token } }
      );

      if (!response.data.success) {
        throw new Error(response.data.message || 'Unable to update product');
      }

      if (response.data.imageCleanupFailed) {
        toast.warning(response.data.message || 'Product updated, but some old images could not be deleted from storage.');
      } else {
        toast.success(response.data.message || 'Product updated');
      }
      navigate('/list');
    } catch (requestError) {
      const message = requestError.response?.data?.message || requestError.message;
      setError(message || 'Unable to update product');
      toast.error(message || 'Unable to update product');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="p-6 text-gray-600">Loading product...</p>;
  }

  if (error && !product) {
    return (
      <div className="p-6" role="alert">
        <p className="text-red-600">{error}</p>
        <button type="button" onClick={() => navigate('/list')} className="mt-4 border px-4 py-2">
          Back to products
        </button>
      </div>
    );
  }

  if (!product) return null;

  const imageCount = Math.max(4, product.image?.length || 0);
  const existingSizes = Array.isArray(product.sizes) ? product.sizes : [];
  const sizeOptions = [...new Set(['S', 'M', 'L', 'XL', 'XXL', ...existingSizes])];

  return (
    <form
      onSubmit={onSubmitHandler}
      className="flex flex-col w-full items-start gap-4 p-6 bg-white shadow-md rounded-lg max-w-3xl mx-auto"
    >
      <div className="w-full">
        <h2 className="mb-2 text-xl font-semibold text-gray-800">Edit Product</h2>
        <p className="text-sm text-gray-500">Unchanged images remain attached to this product.</p>
        <div className="flex flex-wrap gap-4 mt-4">
          {Array.from({ length: imageCount }, (_, index) => {
            const currentUrl = product.image?.[index] || '';
            const disabled = index >= 4 || (!currentUrl && index > (product.image?.length || 0));
            return (
              <ImageUploadSlot
                key={index}
                index={index}
                currentUrl={removedImageIndexes.includes(index) ? '' : currentUrl}
                file={replacementImages[index] || null}
                disabled={disabled}
                onFileChange={(file) => setReplacementImage(index, file)}
                onRemove={() => removeImage(index)}
              />
            );
          })}
        </div>
      </div>

      <div className="w-full">
        <label htmlFor="product-name" className="mb-2 block text-gray-700 font-semibold">Product Name</label>
        <input
          id="product-name"
          onChange={(event) => setName(event.target.value)}
          value={name}
          className="w-full border rounded-md px-3 py-2"
          type="text"
          required
        />
      </div>

      <div className="w-full">
        <label htmlFor="product-description" className="mb-2 block text-gray-700 font-semibold">Description</label>
        <textarea
          id="product-description"
          onChange={(event) => setDescription(event.target.value)}
          value={description}
          className="w-full border rounded-md px-3 py-2"
          required
        />
      </div>

      <div className="flex flex-wrap gap-4 w-full">
        <div>
          <label htmlFor="product-category" className="mb-2 block text-gray-700 font-semibold">Category</label>
          <select
            id="product-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="border rounded-md px-3 py-2"
          >
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Kids">Kids</option>
          </select>
        </div>

        <div>
          <label htmlFor="product-subcategory" className="mb-2 block text-gray-700 font-semibold">Subcategory</label>
          <select
            id="product-subcategory"
            value={subCategory}
            onChange={(event) => setSubCategory(event.target.value)}
            className="border rounded-md px-3 py-2"
          >
            <option value="Topwear">Topwear</option>
            <option value="Bottomwear">Bottomwear</option>
            <option value="Winterwear">Winterwear</option>
          </select>
        </div>

        <div>
          <label htmlFor="product-price" className="mb-2 block text-gray-700 font-semibold">Price ({currency})</label>
          <input
            id="product-price"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="border rounded-md px-3 py-2 w-32"
            type="number"
            min="0.01"
            step="0.01"
            required
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-2 text-gray-700 font-semibold">Product Sizes</legend>
        <div className="flex flex-wrap gap-3">
          {sizeOptions.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => toggleSize(size)}
              aria-pressed={sizes.includes(size)}
              className={`px-3 py-1 border rounded-md ${sizes.includes(size) ? 'bg-blue-100 border-blue-500' : 'bg-gray-100'}`}
            >
              {size}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-gray-700">
        <input
          type="checkbox"
          checked={bestseller}
          onChange={(event) => setBestseller(event.target.checked)}
        />
        Bestseller
      </label>

      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="py-3 px-6 bg-blue-600 text-white font-semibold rounded-md disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => navigate('/list')}
          className="py-3 px-6 border rounded-md disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default Edit;
