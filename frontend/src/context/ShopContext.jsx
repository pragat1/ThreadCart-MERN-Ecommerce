import { createContext, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const getErrorMessage = (error, fallback) =>
  error instanceof Error && error.message ? error.message : fallback;

const getBackendBaseUrl = (backendUrl) => {
  if (typeof backendUrl !== "string" || !backendUrl.trim()) {
    throw new Error("VITE_BACKEND_URL is not configured");
  }

  const normalizedUrl = backendUrl.trim().replace(/\/+$/, "");
  let parsedUrl;

  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    throw new Error("VITE_BACKEND_URL must be an absolute URL");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("VITE_BACKEND_URL must use HTTP or HTTPS");
  }

  return normalizedUrl;
};

const isValidProduct = (product) =>
  product !== null &&
  typeof product === "object" &&
  typeof product._id === "string" &&
  typeof product.name === "string" &&
  typeof product.description === "string" &&
  Number.isFinite(product.price) &&
  typeof product.category === "string" &&
  typeof product.subCategory === "string" &&
  Array.isArray(product.image) &&
  product.image.every((image) => typeof image === "string") &&
  Array.isArray(product.sizes) &&
  product.sizes.every((size) => typeof size === "string");

export const ShopContext = createContext();

export const ShopContextProvider = ({ children }) => {

  const currency = "₹";
  const delivery_fee = 40;
  const backendUrl = import.meta.env.VITE_BACKEND_URL;
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);
  const [token, setToken] = useState("");
  const navigate = useNavigate();

  const productsEmpty =
    !productsLoading && !productsError && products.length === 0;

  // Add product to cart
  const addToCart = async (itemId, size) => {
    if (!size) {
      toast.error("Select a size for the product");
      return;
    }
    let cartData = structuredClone(cartItems);
    if (cartData[itemId]) {
      if (cartData[itemId][size]) {
        cartData[itemId][size] += 1;
      } else {
        cartData[itemId][size] = 1;
      }
    } else {
      cartData[itemId] = {};
      cartData[itemId][size] = 1;
    }
    setCartItems(cartData);
    if (token) {
      try {
        await axios.post(backendUrl + "/api/cart/add", { itemId, size }, { headers: { token } });
        toast.success("Added to cart");
      } catch (error) {
        toast.error(getErrorMessage(error, "Unable to add product to cart"));
      }
    }
  }

  // Get total number of items in the cart
  const getCartItems = () => {
    return Object.values(cartItems).reduce(
      (total, sizes) =>
        total + Object.values(sizes).reduce((sum, qty) => sum + qty, 0),
      0
    );
  };

  // Get total cart price
  const getCartAmount = () => {
    return Object.entries(cartItems).reduce((total, [itemId, sizes]) => {
      let product = products.find((p) => p._id === itemId);
      if (!product) return total;

      return (
        total +
        Object.values(sizes).reduce((sum, qty) => sum + qty * product.price, 0)
      );
    }, 0);
  };

  // Update quantity
  const updateQuantity = async (itemId, size, quantity) => {
    let cartData = structuredClone(cartItems);
    cartData[itemId][size] = quantity;
    setCartItems(cartData);
    if (token) {
      try {
        await axios.post(backendUrl + "/api/cart/update", { itemId, size, quantity }, { headers: { token } });
      } catch (error) {
        toast.error(getErrorMessage(error, "Unable to update cart"));

      }
    }
  };


  // Get products data from backend
  const getProductsData = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);

    try {
      const response = await axios.get(
        `${getBackendBaseUrl(backendUrl)}/api/product/list`
      );
      const data = response.data;

      if (
        data?.success !== true ||
        !Array.isArray(data.products) ||
        !data.products.every(isValidProduct)
      ) {
        throw new Error("Product service returned an invalid response");
      }

      setProducts(data.products);
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Unable to load products from server"
      );
      setProductsError(message);
      toast.error(message);
    } finally {
      setProductsLoading(false);
    }
  }, [backendUrl]);


  // Get user cart data
  const getUserCart = useCallback(async (token) => {
    if (!token) return;

    try {
      const response = await axios.post(
        `${getBackendBaseUrl(backendUrl)}/api/cart/get`,
        {},
        { headers: { token } }
      );
      const data = response.data;

      if (!data?.success) {
        toast.error(data?.message || "Unable to load your cart");
      } else if (
        !data.cartData ||
        typeof data.cartData !== "object" ||
        Array.isArray(data.cartData)
      ) {
        toast.error("Cart service returned an invalid response");
      } else {
        setCartItems(data.cartData);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load your cart"));
    }
  }, [backendUrl]);

  useEffect(() => {
    getProductsData();
  }, [getProductsData]);

  useEffect(() => {
    window.addEventListener("focus", getProductsData);
    return () => window.removeEventListener("focus", getProductsData);
  }, [getProductsData]);

  useEffect(() => {
    if (token) return;

    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      setToken(storedToken);
      getUserCart(storedToken);
    }
  }, [token, getUserCart]);

  return (
    <ShopContext.Provider
      value={{
        products, productsLoading, productsError, productsEmpty,
        currency, delivery_fee,
        search, setSearch, showSearch, setShowSearch,
        cartItems, addToCart, setCartItems,
        getCartItems, getCartAmount,
        updateQuantity, navigate, backendUrl, token, setToken
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};