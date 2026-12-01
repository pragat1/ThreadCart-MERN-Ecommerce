import { useContext, useRef, useState } from 'react';
import Title from '../components/Title';
import CartTotal from '../components/CartTotal';
import { assets } from '../assets/assets';
import { ShopContext } from '../context/ShopContext';
import { FaSpinner } from 'react-icons/fa';
import axios from 'axios';
import { toast } from 'react-toastify';

const createCheckoutId = () =>
  window.crypto?.randomUUID?.() ||
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const PlaceOrder = () => {
const [method, setMethod] = useState('cod');
const [loading, setLoading] = useState(false);
const [checkoutId, setCheckoutId] = useState(createCheckoutId);
const submittingRef = useRef(false);
const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
const razorpayAvailable = Boolean(razorpayKeyId);

const {
navigate,
backendUrl,
token,
cartItems,
setCartItems,
getCartAmount,
delivery_fee,
products
} = useContext(ShopContext);

const [formData, setFormData] = useState({
firstName: '',
lastName: '',
email: '',
street: '',
city: '',
state: '',
pinCode: '',
country: '',
phone: ''
});

const onChangeHandler = (event) => {
const { name, value } = event.target;
setFormData((prevData) => ({
...prevData,
[name]: value
}));
};

const initPay = (order) => {
const options = {
key: razorpayKeyId,
amount: order.amount,
currency: order.currency,
name: 'ThreadCart',
description: 'Order Payment',
order_id: order.id,
receipt: order.receipt,
handler: async (response) => {
try {
const { data } = await axios.post(
backendUrl + '/api/order/verifyRazorpay',
response,
{ headers: { token } }
);

      if (data.success) {
        setCartItems({});
        navigate('/orders');
      } else {
        toast.error(data.message || 'Payment verification failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Payment verification failed');
    }
  }
};

const razorpay = new window.Razorpay(options);
razorpay.on('payment.failed', async () => {
  try {
    await axios.post(
      backendUrl + '/api/order/paymentFailed',
      { razorpay_order_id: order.id },
      { headers: { token } }
    );
  } catch (error) {
    toast.error(error.response?.data?.message || 'Unable to update payment status. Check your orders.');
  }
  setCheckoutId(createCheckoutId());
  toast.error('Payment failed. Please try again or choose Cash on Delivery.');
});
razorpay.open();


};

const onSubmitHandler = async (event) => {
event.preventDefault();
if (submittingRef.current || loading) return;
if (!token) {
  toast.error('Please log in before placing your order.');
  navigate('/login');
  return;
}

submittingRef.current = true;
setLoading(true);

try {
  const orderItems = [];

  for (const category in cartItems) {
    for (const size in cartItems[category]) {
      if (cartItems[category][size] > 0) {
        const itemInfo = products.find(
          (product) => product._id === category
        );

        if (itemInfo) {
          orderItems.push({
            ...itemInfo,
            size,
            quantity: cartItems[category][size]
          });
        }
      }
    }
  }

  if (orderItems.length === 0) {
    toast.error('Your cart is empty. Add products before placing an order.');
    navigate('/cart');
    return;
  }

  if (method === 'razorpay' && !razorpayAvailable) {
    toast.error('Online payment is not configured. Please choose Cash on Delivery.');
    return;
  }

  const orderData = {
    address: formData,
    items: orderItems,
    amount: getCartAmount() + delivery_fee,
    checkoutId,
  };

  switch (method) {
    case 'cod': {
      const response = await axios.post(
        backendUrl + '/api/order/place',
        orderData,
        { headers: { token } }
      );

      if (response.data.success) {
        setCheckoutId(createCheckoutId());
        setCartItems({});
        navigate('/orders');
      } else {
        toast.error(response.data.message || 'Unable to place your order.');
      }
      break;
    }

    case 'razorpay': {
      if (typeof window.Razorpay !== 'function') {
        toast.error('Online payment is unavailable. Please choose Cash on Delivery.');
        break;
      }

      const responseRazorpay = await axios.post(
        backendUrl + '/api/order/razorpay',
        orderData,
        { headers: { token } }
      );

      if (responseRazorpay.data.success && responseRazorpay.data.order) {
        initPay(responseRazorpay.data.order);
      } else {
        toast.error(responseRazorpay.data.message || 'Unable to start online payment.');
      }
      break;
    }

    default:
      break;
  }
} catch (error) {
  toast.error(error.response?.data?.message || 'Unable to place your order. Please try again.');
} finally {
  setLoading(false);
  submittingRef.current = false;
}


};

return ( <form
   onSubmit={onSubmitHandler}
   className='flex flex-col sm:flex-row justify-between gap-4 pt-5 sm:pt-14 min-h-[80vh] border-t'
 > <div className='flex flex-col gap-4 w-full sm:max-w-[480px]'> <div className='text-xl sm:text-2xl my-3'>
<Title text1={'DELIVERY'} text2={'INFORMATION'} /> </div>

    <div className="flex gap-3">
      <input required onChange={onChangeHandler} name='firstName' value={formData.firstName} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="First name" />
      <input required onChange={onChangeHandler} name='lastName' value={formData.lastName} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="Last name" />
    </div>

    <input required onChange={onChangeHandler} name='email' value={formData.email} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="email" placeholder="E-mail address" />
    <input required onChange={onChangeHandler} name='street' value={formData.street} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="Street" />

    <div className="flex gap-3">
      <input required onChange={onChangeHandler} name='city' value={formData.city} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="City" />
      <input required onChange={onChangeHandler} name='state' value={formData.state} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="State" />
    </div>

    <div className="flex gap-3">
      <input required onChange={onChangeHandler} name='pinCode' value={formData.pinCode} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="number" placeholder="Pin Code" />
      <input required onChange={onChangeHandler} name='country' value={formData.country} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="text" placeholder="Country" />
    </div>

    <input required onChange={onChangeHandler} name='phone' value={formData.phone} className="border border-gray-300 rounded py-1.5 px-3.5 w-full" type="number" placeholder="Phone" />
  </div>

  <div className='mt-8'>
    <div className='mt-8 min-w-80'>
      <CartTotal />
    </div>

    <div className='mt-12'>
      <Title text1={'PAYMENT'} text2={'METHOD'} />

      <div className="flex flex-col lg:flex-row gap-3">
        <div
          onClick={() => {
            if (razorpayAvailable && !loading) {
              if (method !== 'razorpay') setCheckoutId(createCheckoutId());
              setMethod('razorpay');
            } else {
              if (!razorpayAvailable) {
                toast.error('Online payment is not configured. Please choose Cash on Delivery.');
              }
            }
          }}
          aria-disabled={!razorpayAvailable || loading}
          className={`flex items-center gap-3 border p-2.5 ${razorpayAvailable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'} ${method === 'razorpay' ? 'bg-gray-100' : ''}`}
        >
          <p className={`w-3.5 h-3.5 border rounded-full shrink-0 ${method === 'razorpay' ? 'bg-green-400' : ''}`}></p>
          <img className="h-5 mx-4" src={assets.razorpay_logo} alt="Razorpay Logo" />
        </div>

        <div
          onClick={() => {
            if (loading) return;
            if (method !== 'cod') setCheckoutId(createCheckoutId());
            setMethod('cod');
          }}
          aria-disabled={loading}
          className={`flex items-center gap-3 border p-2.5 ${loading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'} ${method === 'cod' ? 'bg-gray-100' : ''}`}
        >
          <p className={`w-3.5 h-3.5 border rounded-full shrink-0 ${method === 'cod' ? 'bg-green-400' : ''}`}></p>
          <p className="text-gray-500 text-sm font-medium mx-4">CASH ON DELIVERY</p>
        </div>
      </div>

      <div className='w-full text-end mt-8'>
        {loading ? (
          <button type="button" disabled className='bg-black text-white px-16 py-3 text-sm flex justify-center items-center gap-2'>
            <FaSpinner className='animate-spin' />
            Placing Order...
          </button>
        ) : (
          <button type='submit' className='bg-black text-white px-16 py-3 text-sm'>
            PLACE ORDER
          </button>
        )}
      </div>
    </div>
  </div>
</form>


);
};

export default PlaceOrder;
