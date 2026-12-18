import type { Metadata } from 'next';
import Link from 'next/link';
import { Package, ShoppingBag, User } from 'lucide-react';
import { CustomerLogoutButton } from '@/components/store/CustomerLogoutButton';
import { OrderWhatsAppSupportButton } from '@/components/store/OrderWhatsAppSupportButton';
import { StoreShell } from '@/components/store/StoreShell';
import { formatDateTime, formatINR } from '@/lib/format';
import { getStoreSettings } from '@/lib/repo/catalog';
import { getAuthenticatedCustomerData } from '@/lib/repo/customer-accounts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Account',
  description: 'View your SN STORE customer profile, order history, and tracking details.',
};

export default async function CustomerAccountPage() {
  const settings = getStoreSettings();
  const authData = await getAuthenticatedCustomerData();

  return (
    <StoreShell>
      <div className="max-w-5xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        {!authData ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <div className="w-14 h-14 rounded-full bg-blush-pink flex items-center justify-center text-primary">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="font-label text-label-md text-primary uppercase tracking-wider">
                Customer Portal
              </p>
              <h1 className="font-headline text-headline-lg text-on-surface mt-1">
                Sign In to Your SN STORE Account
              </h1>
              <p className="font-body text-body-md text-on-surface-variant max-w-lg mx-auto mt-2">
                View all your past and active orders, check delivery status, or message WhatsApp
                support directly from your order history. Guest checkout stays available anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-md justify-center">
              <Link
                href="/account/login"
                className="px-6 py-3 rounded-sm bg-deep-brown text-pure-white font-label text-label-lg hover:bg-primary transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/account/register"
                className="px-6 py-3 rounded-sm border border-deep-brown text-on-surface font-label text-label-lg hover:bg-blush-pink transition-colors"
              >
                Create Account
              </Link>
              <Link
                href="/track-order"
                className="px-6 py-3 rounded-sm border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low transition-colors"
              >
                Guest Order Tracking
              </Link>
            </div>
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
              <div>
                <p className="font-label text-label-md text-primary uppercase tracking-wider">
                  Welcome Back
                </p>
                <h1 className="font-headline text-headline-lg text-on-surface">
                  {authData.session.name}
                </h1>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {authData.session.email}
                  {authData.session.phone ? ` · ${authData.session.phone}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  href="/shop"
                  className="px-4 py-2 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
                >
                  Browse Collection
                </Link>
                <CustomerLogoutButton />
              </div>
            </header>

            <section className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Your Orders ({authData.orders.length})
                </h2>
                <Link href="/track-order" className="font-label text-label-md text-primary underline">
                  Track by Order ID
                </Link>
              </div>

              {authData.orders.length === 0 ? (
                <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <ShoppingBag className="w-8 h-8 text-primary" />
                  <p className="font-title text-title-md text-on-surface">No orders placed yet</p>
                  <p className="font-body text-body-sm text-on-surface-variant max-w-md">
                    Any guest or signed-in orders placed using {authData.session.email} will
                    appear here automatically.
                  </p>
                  <div className="flex gap-gutter-sm pt-2">
                    <Link
                      href="/shop"
                      className="px-5 py-2.5 rounded-sm bg-deep-brown text-pure-white font-label text-label-md hover:bg-primary"
                    >
                      Explore Store
                    </Link>
                    <Link
                      href="/build-gift-hamper"
                      className="px-5 py-2.5 rounded-sm border border-deep-brown text-on-surface font-label text-label-md hover:bg-blush-pink"
                    >
                      Build a Gift Hamper
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {authData.orders.map((order) => (
                    <article
                      key={order.id}
                      className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-title text-title-md text-on-surface tabular-nums">
                              #{order.order_number}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-blush-pink text-on-primary-container font-label text-label-sm capitalize">
                              {order.status}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-sm capitalize">
                              {order.payment_status === 'paid' ? 'Paid' : 'Payment Pending'}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-variant mt-1">
                            Placed {formatDateTime(order.created_at)} · Delivering to {order.city},{' '}
                            {order.pincode}
                          </p>
                        </div>
                        <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                          {formatINR(order.total)}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2">
                        {(order.items ?? []).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 font-body text-body-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Package className="w-4 h-4 text-primary shrink-0" />
                              <span className="truncate text-on-surface">
                                {item.name} × {item.quantity}
                              </span>
                            </div>
                            <span className="tabular-nums text-on-surface-variant shrink-0">
                              {formatINR(item.line_total)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-2 border-t border-outline-variant">
                        <Link
                          href={`/order/${order.order_number}`}
                          className="font-label text-label-md text-primary hover:underline"
                        >
                          View Full Order Details &amp; Timeline
                        </Link>
                        <OrderWhatsAppSupportButton
                          orderNumber={order.order_number}
                          whatsappNumber={settings.whatsappNumber}
                          supportMessage={settings.whatsappSupportMessage}
                          label={`WhatsApp Support (#${order.order_number})`}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </StoreShell>
  );
}
