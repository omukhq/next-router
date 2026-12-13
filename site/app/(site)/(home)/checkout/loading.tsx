import { Platform } from '@/components/platform';

export default function CheckoutLoading() {
  return (
    <Platform name="Checkout" busy>
      The skeleton from <code>loading.tsx</code>. The move is already complete:
      this is the new page on screen.
    </Platform>
  );
}
