import styles from './missing.module.css';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Search } from 'lucide-react';

export const metadata = { title: 'صفحه پیدا نشد | نوتاوا' };

export default function NotFound() {
  return (
    <main className={styles.scene} data-missing="">
      <Link href="/" aria-label="خانهٔ نوتاوا">
        <Image
          src="/brand/notava-logo.png"
          alt="نوتاوا"
          width={142}
          height={38}
          priority
        />
      </Link>
      <section>
        <div className={styles.book} aria-hidden="true">
          <i />
          <i />
          <div className={styles.sheet}>
            <span>۴۰۴</span>
            <Search strokeWidth={2.5} />
          </div>
        </div>
        <h1>این صفحه پیدا نشد</h1>
        <p>آدرس صفحه رو بررسی کن یا از دفترت دوباره دنبالش بگرد.</p>
        <div className={styles.actions}>
          <Link href="/workspace">
            رفتن به دفترم <ArrowLeft size={18} />
          </Link>
          <Link href="/">صفحهٔ اصلی</Link>
        </div>
      </section>
    </main>
  );
}
