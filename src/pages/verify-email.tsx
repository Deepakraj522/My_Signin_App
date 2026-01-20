import { useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import styles from "@/styles/Home.module.css";
import { getApiBaseUrl } from "@/utils/api";

export default function VerifyEmail() {
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) return;

    const { token } = router.query;

    if (!token) {
      // No token provided, redirect to home with error
      router.push("/?error=invalid_token");
      return;
    }

    // Redirect to backend API which handles verification and redirects back
    window.location.href = `${getApiBaseUrl()}/api/verify-email?token=${token}`;
  }, [router.isReady, router.query, router]);

  return (
    <>
      <Head>
        <title>Verify Email</title>
        <meta name="description" content="Email verification" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Email Verification</h1>
            <p style={{ textAlign: "center" }}>Verifying your email...</p>
          </div>
        </main>
      </div>
    </>
  );
}
