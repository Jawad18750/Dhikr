import { redirect } from 'next/navigation';

/** The apps page is in Arabic; this URL leads to it. */
export default function Page() {
  redirect('/apps');
}
