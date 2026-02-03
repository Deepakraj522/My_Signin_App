import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { getApiBaseUrl } from "@/utils/api";

axios.defaults.withCredentials = true;

export default function LandingPage() {
  const router = useRouter();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    // Check if already logged in via localStorage first (prevents redirect loop)
    const storedUsername = localStorage.getItem('username');
    if (storedUsername) {
      // User is logged in, redirect to home
      window.location.href = '/home';
      return;
    }
    // No localStorage, show landing page
    setIsCheckingAuth(false);
  }, []);

  if (isCheckingAuth) {
    return (
      <div style={styles.loadingContainer}>
        <p style={styles.loadingText}>Loading...</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>ChampAI - AI UI Generator</title>
        <meta name="description" content="Create beautiful single-page UIs with AI" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div style={styles.page}>
        {/* Header */}
        <header style={styles.header}>
          <h1 style={styles.logo}>ChampAI</h1>
          <nav style={styles.nav}>
            <Link href="/signin" style={styles.navLink}>Sign In</Link>
            <Link href="/signup" style={styles.navButtonPrimary}>Get Started</Link>
          </nav>
        </header>

        {/* Hero Section */}
        <main style={styles.main}>
          <div style={styles.heroContent}>
            <h2 style={styles.heroTitle}>
              Create Beautiful UIs<br />
              <span style={styles.heroGradient}>With Just Words</span>
            </h2>
            <p style={styles.heroSubtitle}>
              Describe your page in plain English. Our AI generates stunning,
              production-ready single-page designs instantly.
            </p>
            <div style={styles.heroCTA}>
              <Link href="/signup" style={styles.ctaButton}>
                Start Creating Free
              </Link>
              <Link href="/signin" style={styles.ctaButtonSecondary}>
                Sign In
              </Link>
            </div>
          </div>

          {/* Feature Cards */}
          <div style={styles.features}>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>AI</div>
              <h3 style={styles.featureTitle}>AI-Powered</h3>
              <p style={styles.featureText}>Describe what you want, AI creates it</p>
            </div>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>JSON</div>
              <h3 style={styles.featureTitle}>JSON Output</h3>
              <p style={styles.featureText}>Export clean, structured JSON code</p>
            </div>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>Edit</div>
              <h3 style={styles.featureTitle}>Easy Editing</h3>
              <p style={styles.featureText}>Refine your design with chat</p>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer style={styles.footer}>
          <p style={styles.footerText}>Built with Next.js & DeepSeek AI</p>
        </footer>
      </div>
    </>
  );
}

// Styles
const styles: { [key: string]: React.CSSProperties } = {
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#0a0a0a',
  },
  loadingText: {
    color: '#fff',
    fontSize: '16px',
  },
  page: {
    minHeight: '100vh',
    backgroundColor: '#0a0a0a',
    color: '#ffffff',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },

  // Header
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 40px',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  },
  logo: {
    margin: 0,
    fontSize: '24px',
    fontWeight: 700,
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  navLink: {
    color: 'rgba(255,255,255,0.7)',
    textDecoration: 'none',
    fontSize: '14px',
    padding: '8px 16px',
    borderRadius: '8px',
    transition: 'color 0.2s',
  },
  navButtonPrimary: {
    backgroundColor: '#667eea',
    color: '#fff',
    textDecoration: 'none',
    fontSize: '14px',
    padding: '10px 20px',
    borderRadius: '8px',
    fontWeight: 500,
  },

  // Main
  main: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '80px 40px',
    textAlign: 'center',
  },
  heroContent: {
    marginBottom: '80px',
  },
  heroTitle: {
    fontSize: '48px',
    fontWeight: 700,
    lineHeight: 1.2,
    marginBottom: '24px',
  },
  heroGradient: {
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroSubtitle: {
    fontSize: '18px',
    color: 'rgba(255,255,255,0.6)',
    maxWidth: '600px',
    margin: '0 auto 40px',
    lineHeight: 1.6,
  },
  heroCTA: {
    display: 'flex',
    gap: '16px',
    justifyContent: 'center',
  },
  ctaButton: {
    backgroundColor: '#667eea',
    color: '#fff',
    textDecoration: 'none',
    fontSize: '16px',
    padding: '14px 32px',
    borderRadius: '10px',
    fontWeight: 600,
    transition: 'transform 0.2s',
  },
  ctaButtonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#fff',
    textDecoration: 'none',
    fontSize: '16px',
    padding: '14px 32px',
    borderRadius: '10px',
    fontWeight: 500,
    border: '1px solid rgba(255,255,255,0.2)',
  },

  // Features
  features: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '24px',
  },
  featureCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    padding: '32px 24px',
    textAlign: 'center',
  },
  featureIcon: {
    width: '48px',
    height: '48px',
    margin: '0 auto 16px',
    borderRadius: '12px',
    backgroundColor: 'rgba(102,126,234,0.2)',
    color: '#667eea',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: 700,
  },
  featureTitle: {
    fontSize: '18px',
    fontWeight: 600,
    marginBottom: '8px',
  },
  featureText: {
    fontSize: '14px',
    color: 'rgba(255,255,255,0.5)',
    margin: 0,
  },

  // Footer
  footer: {
    textAlign: 'center',
    padding: '40px',
    borderTop: '1px solid rgba(255,255,255,0.1)',
  },
  footerText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: '13px',
    margin: 0,
  },
};
