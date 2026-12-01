import { useEffect, useState } from 'react';
import { assets } from '../assets/assets';

const ImageUploadSlot = ({
  index,
  currentUrl = '',
  file,
  disabled = false,
  onFileChange,
  onRemove,
  showCaption = true,
}) => {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const hasImage = Boolean(file || currentUrl);

  return (
    <div className="relative w-24">
      <label htmlFor={`image${index + 1}`} className={disabled ? 'block opacity-50' : 'block cursor-pointer'}>
        <img
          className="w-24 h-24 object-cover border rounded-md shadow-sm"
          src={previewUrl || currentUrl || assets.upload_area}
          alt={currentUrl || file ? `Product image ${index + 1}` : `Upload image ${index + 1}`}
        />
        {showCaption && (
          <span className="block mt-1 text-xs text-gray-600">
            {currentUrl || file ? `Replace image ${index + 1}` : `Add image ${index + 1}`}
          </span>
        )}
        <input
          id={`image${index + 1}`}
          type="file"
          accept="image/*"
          disabled={disabled}
          onChange={(event) => {
            onFileChange(event.target.files?.[0] || null);
            event.target.value = '';
          }}
          hidden
        />
      </label>
      {hasImage && (
        <button
          type="button"
          aria-label={`Remove image ${index + 1}`}
          title={`Remove image ${index + 1}`}
          onClick={onRemove}
          className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"
        >
          <img src={assets.bin_icon} alt="" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export default ImageUploadSlot;
