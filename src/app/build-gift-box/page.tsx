import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function LegacyBuildGiftBoxRedirectPage() {
  redirect('/build-gift-hamper');
}
