'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Lock, Tag } from 'lucide-react';
import { formatINR, getCardThumbnailSrc, isValidIndianPhone, isValidIndianPin } from '@/lib/format';
import type { StoreSettings } from '@/lib/types';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton';
import { useStore } from './StoreContext';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function CheckoutClient({
  settings,
  razorpayConfigured,
}: {
  settings: StoreSettings;
  razorpayConfigured: boolean;
}) {
  const router = useRouter();
  const { cart, subtotal, clearCart } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [landmark, setLandmark] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [idempotencyKey] = useState(
    () => `SN-IDEMP-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
  const [paymentMethod, setPaymentMethod] = useState<'pending_payment' | 'razorpay'>('pending_payment');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (appliedCoupon) {
      // Re-validate if cart changes
      fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: appliedCoupon.code, subtotal }),
      })
        .then((r) => r.json())
        .then((data: { valid: boolean; code: string; discountAmount: number; message: string }) => {
          if (data.valid) {
            setAppliedCoupon({
              code: data.code,
              discountAmount: data.discountAmount,
              message: data.message,
            });
          } else {
            setAppliedCoupon(null);
          }
        })
        .catch(() => {});
    }
  }, [subtotal]); // eslint-disable-line react-hooks/exhaustive-deps

  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const netAfterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    netAfterDiscount === 0 || netAfterDiscount >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;
  const finalTotal = netAfterDiscount + shippingFee;

  async function handleApplyCoupon() {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const data = (await res.json()) as {
        valid: boolean;
        code: string;
        discountAmount: number;
        message: string;
      };
      if (!data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.message || 'Invalid coupon.');
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discountAmount: data.discountAmount,
        message: data.message,
      });
    } catch {
      setCouponError('Unable to validate coupon.');
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (customerEmail.trim() && !customerEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address or leave it blank.');
      return;
    }
    if (!isValidIndianPhone(customerPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!addressLine1.trim() || !city.trim() || !state.trim()) {
      setErrorMsg('Please enter your complete delivery address.');
      return;
    }
    if (!isValidIndianPin(pincode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    if (paymentMethod === 'razorpay' && !razorpayConfigured) {
      setErrorMsg(
        'Online payment gateway is currently inactive. Complete your order request below.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const orderPayload = {
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim(),
        locality: locality.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        landmark: landmark.trim(),
        deliveryInstructions: deliveryInstructions.trim(),
        idempotencyKey,
        paymentMethod,
        couponCode: appliedCoupon?.code,
        giftMessage: giftMessage.trim(),
        items: cart.map((item) => ({
          itemType: item.itemType,
          productId: item.productId,
          variant: item.variant,
          quantity: item.quantity,
          personalisationNote: item.personalisationNote,
          customBox: item.customBox,
        })),
      };

      if (paymentMethod === 'razorpay') {
        // Initiate Razorpay order when configured
        const rzpRes = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amountInr: finalTotal }),
        });
        const rzpData = (await rzpRes.json()) as {
          error?: string;
          razorpayOrderId?: string;
          amount?: number;
          keyId?: string;
        };
        if (!rzpRes.ok || !rzpData.razorpayOrderId) {
          setErrorMsg(rzpData.error || 'Could not initiate Razorpay checkout.');
          setSubmitting(false);
          return;
        }
        // Standard Razorpay Checkout.js handoff (loaded only when live keys exist)
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const Rzp = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
          const instance = new Rzp({
            key: rzpData.keyId,
            amount: rzpData.amount,
            currency: 'INR',
            name: settings.storeName,
            description: settings.tagline,
            order_id: rzpData.razorpayOrderId,
            prefill: {
              name: customerName,
              email: customerEmail,
              contact: customerPhone,
            },
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              const verifyRes = await fetch('/api/payments/razorpay/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...response, orderInput: orderPayload }),
              });
              const verifyData = (await verifyRes.json()) as {
                order?: { order_number: string };
                error?: string;
              };
              if (verifyRes.ok && verifyData.order) {
                clearCart();
                router.push(`/order/${verifyData.order.order_number}`);
              } else {
                setErrorMsg(verifyData.error || 'Payment verification failed.');
                setSubmitting(false);
              }
            },
            modal: {
              ondismiss: () => setSubmitting(false),
            },
          });
          instance.open();
        };
        document.body.appendChild(script);
        return;
      }

      // Direct order submission (payment pending)
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });
      const data = (await res.json()) as {
        order?: { order_number: string };
        error?: string;
      };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Unable to place order.');
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/order/${data.order.order_number}`);
    } catch {
      setErrorMsg('Network error placing order. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Focused Checkout Header */}
      <header className="bg-surface border-b border-outline-variant py-gutter-md px-gutter-md lg:px-gutter-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 sm:gap-1.5 font-label text-label-md text-on-surface-variant hover:text-primary whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Continue Shopping</span>
            <span className="sm:hidden">Shop</span>
          </Link>
          <Link href="/" className="font-headline text-title-lg sm:text-headline-sm text-on-surface whitespace-nowrap">
            {settings.storeName}
          </Link>
          <span className="inline-flex items-center gap-1 font-label text-label-md text-success whitespace-nowrap">
            <Lock className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Secure Checkout</span>
            <span className="sm:hidden">Secure</span>
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl pb-24 md:pb-gutter-xl">
        <div className="mb-gutter-lg pb-gutter-sm border-b border-outline-variant">
          <h1 className="font-headline text-headline-lg text-on-surface">Checkout</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Gift-ready ribboned packaging on every order · Pan-India dispatch in 24–48 hrs
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Your shopping bag is empty
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Add anime collectibles, jewellery, accessories, or build a personalised gift hamper
              before checking out.
            </p>
            <div className="flex gap-gutter-md">
              <Link
                href="/shop"
                className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary"
              >
                Explore Shop
              </Link>
              <Link
                href="/build-gift-hamper"
                className="px-6 py-3 rounded-sm border border-deep-brown text-on-surface font-label text-label-lg hover:bg-blush-pink"
              >
                Build a Gift Hamper
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
          >
            {/* Left Forms */}
            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              {/* Customer Details */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
                <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
                  Customer Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-md text-on-surface">Full Name *</span>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      Mobile Number (+91) *
                    </span>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98201 44510"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      Email Address (Optional)
                    </span>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="ananya@example.in"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
              </section>

              {/* Delivery Address */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
                <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
                  Delivery Address (India)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      House / Flat Number *
                    </span>
                    <input
                      type="text"
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="Flat 402, Gulmohar Heights"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">Street / Road</span>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Pali Hill Road"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">Area / Locality</span>
                    <input
                      type="text"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="Bandra West"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">City *</span>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Mumbai"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">State *</span>
                    <select
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">PIN Code *</span>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="400050"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md tabular-nums focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-md text-on-surface">
                      Landmark (Optional)
                    </span>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near Bandra Gymkhana"
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-md text-on-surface">
                      Delivery Instructions (Optional)
                    </span>
                    <input
                      type="text"
                      maxLength={200}
                      value={deliveryInstructions}
                      onChange={(e) => setDeliveryInstructions(e.target.value)}
                      placeholder="Call upon arrival, leave with security, etc."
                      className="rounded-sm border border-outline-variant bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                    />
                  </label>
                </div>
              </section>

              {/* Personalised Gift Message */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
                <h2 className="font-headline text-headline-sm text-on-surface mb-1">
                  Complimentary Gift Note
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant mb-gutter-sm">
                  Add a personalised card message included inside your SN STORE keepsake box.
                </p>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Optional heartfelt note for your recipient..."
                  className="w-full rounded-sm border border-outline-variant bg-surface p-3 text-body-md focus:border-primary focus:outline-none"
                />
              </section>

              {/* Order Confirmation & Payment Status */}
              <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
                <h2 className="font-headline text-headline-sm text-on-surface mb-2">
                  Order Confirmation &amp; Payment Status
                </h2>
                <div className="p-gutter-md rounded-sm border border-outline-variant bg-surface-container-low flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-title text-title-md text-on-surface">
                      Submit Order Request (Payment Pending)
                    </p>
                    <span className="px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-sm">
                      Payment Pending · Unpaid
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Online payment checkout is currently inactive. Submitting this form records your
                    order immediately with unpaid status without collecting payment.
                  </p>
                </div>

                {settings.razorpayEnabled && razorpayConfigured && (
                  <div className="flex flex-col gap-gutter-sm mt-3">
                    <label
                      className={`flex items-start gap-gutter-md p-gutter-md rounded-sm border cursor-pointer ${
                        paymentMethod === 'razorpay'
                          ? 'border-2 border-primary bg-surface-container-low'
                          : 'border-outline-variant bg-surface-container-lowest'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'razorpay'}
                        onChange={() => setPaymentMethod('razorpay')}
                        className="mt-1 text-primary"
                      />
                      <div>
                        <p className="font-title text-title-md text-on-surface">
                          Online Payment (Razorpay · UPI / Cards / NetBanking)
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Pay securely via Razorpay UPI, Cards, or NetBanking.
                        </p>
                      </div>
                    </label>
                  </div>
                )}
              </section>
            </div>

            {/* Right Summary */}
            <aside className="lg:col-span-5 lg:sticky lg:top-8 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
                Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
              </h2>

              <div className="flex flex-col gap-gutter-md max-h-80 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-gutter-md">
                    <img
                      src={getCardThumbnailSrc(item.image || '/images/hero-multi-category.jpg')}
                      alt={item.name}
                      loading="lazy"
                      className="w-16 h-16 object-cover rounded-sm border border-outline-variant shrink-0 bg-soft-beige"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-editorial text-editorial-md text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {item.variant ? `${item.variant} · ` : ''}Qty: {item.quantity}
                      </p>
                      {item.personalisationNote && (
                        <p className="font-body text-body-sm text-primary italic truncate">
                          Note: {item.personalisationNote}
                        </p>
                      )}
                    </div>
                    <p className="font-title text-title-md tabular-nums shrink-0">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Coupon Box */}
              <div className="pt-gutter-sm border-t border-outline-variant flex flex-col gap-2">
                <div className="flex gap-gutter-xs">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 absolute left-3 top-2.5 text-on-surface-variant" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (try MEMORIES10)"
                      aria-label="Discount code"
                      className="w-full rounded-sm border border-outline-variant bg-surface pl-9 pr-3 py-2 text-body-sm uppercase focus:border-primary focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-sm border border-deep-brown font-label text-label-md hover:bg-blush-pink transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="font-body text-body-sm text-success flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{appliedCoupon.message}</span>
                  </p>
                )}
                {couponError && <p className="font-body text-body-sm text-error">{couponError}</p>}
              </div>

              {/* Totals */}
              <div className="flex flex-col gap-1.5 border-t border-outline-variant pt-gutter-md font-body text-body-md">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Delivery Charges</span>
                  <span className={shippingFee === 0 ? 'text-success' : 'tabular-nums'}>
                    {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">
                      Discount ({appliedCoupon?.code})
                    </span>
                    <span className="text-success tabular-nums">-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-outline-variant font-title text-title-lg text-on-surface">
                  <span>Final Total</span>
                  <span className="tabular-nums">{formatINR(finalTotal)}</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-sm bg-error-container text-error font-body text-body-sm">
                  {errorMsg}
                </div>
              )}

              <div className="p-3 rounded-sm bg-surface-container-low border border-outline-variant text-body-sm text-on-surface-variant">
                <strong className="text-on-surface">No Return &amp; No Refund Policy:</strong>{' '}
                No returns or refunds for change of mind. Please review product descriptions before
                ordering. Contact support within 48h for damaged, defective, or incorrect items
                (statutory rights under Indian consumer law apply). See{' '}
                <Link href="/policies/terms" className="text-primary underline">
                  Terms &amp; Conditions
                </Link>
                .
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-sm bg-deep-brown text-pure-white hover:bg-primary disabled:opacity-55 font-label text-label-lg transition-colors duration-state-change"
              >
                {submitting
                  ? 'Confirming Your Order...'
                  : paymentMethod === 'razorpay' && razorpayConfigured
                    ? `Pay via Razorpay · ${formatINR(finalTotal)}`
                    : `Submit Order Request · ${formatINR(finalTotal)}`}
              </button>

              <p className="font-body text-body-sm text-on-surface-variant text-center">
                Gift-ready packaging · Pan-India dispatch
              </p>
            </aside>
          </form>
        )}
      </main>
      <FloatingWhatsAppButton
        whatsappNumber={settings.whatsappNumber}
        whatsappWelcomeMessage={settings.whatsappWelcomeMessage}
        whatsappSupportMessage={settings.whatsappSupportMessage}
      />
    </div>
  );
}
