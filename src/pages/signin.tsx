import Head from "next/head";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import styles from "@/styles/Home.module.css";
import { getApiBaseUrl } from "@/utils/api";

axios.defaults.withCredentials = true;

interface LoginForm {
  username: string;
  password: string;
}

export default function Home() {
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  useEffect(() => {
    // Get query params
    const params = new URLSearchParams(window.location.search);
    const returnUrlParam = params.get('returnUrl');
    const verified = params.get('verified');
    const error = params.get('error');

    if (returnUrlParam) {
      setReturnUrl(returnUrlParam);
    } else {
      // Default to current origin + /home so user returns to the same domain after OAuth
      setReturnUrl(`${window.location.origin}/home`);
    }

    // Handle verification success
    if (verified === 'true') {
      setIsError(false);
      setMessage('Email verified successfully! You can now sign in.');
      // Clean up URL
      window.history.replaceState({}, '', '/signin');
    }

    // Handle verification errors
    if (error) {
      setIsError(true);
      switch (error) {
        case 'invalid_token':
          setMessage('Invalid verification link. Please request a new one.');
          break;
        case 'token_expired':
          setMessage('Verification link has expired. Please request a new one.');
          break;
        case 'verification_failed':
          setMessage('Verification failed. Please try again.');
          break;
        case 'auth_failed':
          setMessage('Authentication failed. Please try again.');
          break;
        default:
          setMessage('An error occurred. Please try again.');
      }
      // Clean up URL
      window.history.replaceState({}, '', '/signin');
    }

    // Check if already logged in via localStorage (consistent with landing page)
    const storedUsername = localStorage.getItem('username');
    if (storedUsername) {
      // User is logged in, redirect to home
      if (returnUrlParam) {
        redirectWithSSOToken(returnUrlParam);
      } else {
        window.location.href = '/home';
      }
      return;
    }
    // Not logged in, show signin form
    setIsCheckingAuth(false);
  }, []);

  const redirectWithSSOToken = async (targetUrl: string) => {
    try {
      const response = await axios.post(`${getApiBaseUrl()}/api/sso/generate`, {}, { timeout: 5000 });
      if (response.data.success) {
        // Parse URL and remove any existing ssoToken to avoid conflicts
        const url = new URL(targetUrl);
        url.search = ''; // Clear all query params
        url.searchParams.set('ssoToken', response.data.ssoToken);
        window.location.href = url.toString();
      } else {
        // Failed to generate token, show login form
        setIsCheckingAuth(false);
      }
    } catch (error) {
      console.error('SSO token generation error:', error);
      // Failed, show login form instead of redirecting to profile
      setIsCheckingAuth(false);
    }
  };

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${getApiBaseUrl()}/api/login`, data);

      if (response.data.success) {
        setIsError(false);
        localStorage.setItem("username", data.username);
        // Store session token for cross-site logout
        if (response.data.sessionToken) {
          localStorage.setItem("sessionToken", response.data.sessionToken);
        }

        setMessage("Login successful! Redirecting...");

        // Check if returnUrl points to a DIFFERENT origin (cross-domain SSO)
        const isCrossDomain = returnUrl && !returnUrl.startsWith(window.location.origin);
        if (isCrossDomain && returnUrl) {
          setTimeout(() => redirectWithSSOToken(returnUrl), 500);
        } else {
          // Same domain - just redirect directly (cookie already set)
          setTimeout(() => {
            window.location.href = "/home";
          }, 500);
        }
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          setMessage("Invalid username or password");
        } else if (error.response?.status === 403 && error.response?.data?.needsVerification) {
          // User needs to verify email
          setNeedsVerification(true);
          setVerificationEmail(error.response.data.email);
          setMessage("Please verify your email before logging in.");
        } else {
          setMessage(error.response?.data?.error || "An error occurred. Please try again.");
        }
      } else {
        setMessage("An error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Resend verification email
  const handleResendVerification = async () => {
    if (!verificationEmail) return;

    setIsResending(true);
    try {
      await axios.post(`${getApiBaseUrl()}/api/resend-verification`, {
        email: verificationEmail
      });
      setIsError(false);
      setMessage("Verification email sent! Please check your inbox.");
    } catch (error) {
      setIsError(true);
      setMessage("Failed to resend verification email. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className={styles.page}>
        <main className={styles.main}>
          <p>Checking authentication...</p>
        </main>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Sign In</title>
        <meta name="description" content="Sign in to your account" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Sign In</h1>

            {returnUrl && (
              <p style={{ fontSize: '0.85rem', color: '#4a9eff', marginBottom: '1rem' }}>
                Sign in to continue to the other site
              </p>
            )}

            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={() => {
                const googleAuthUrl = returnUrl
                  ? `${getApiBaseUrl()}/api/auth/google?returnUrl=${encodeURIComponent(returnUrl)}`
                  : `${getApiBaseUrl()}/api/auth/google`;
                window.location.href = googleAuthUrl;
              }}
              className={styles.googleButton}
            >
              <svg className={styles.googleIcon} viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>

            <div className={styles.divider}>
              <span className={styles.dividerLine}></span>
              <span className={styles.dividerText}>or</span>
              <span className={styles.dividerLine}></span>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
              <div className={styles.inputGroup}>
                <label htmlFor="username" className={styles.label}>
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  className={styles.input}
                  {...register("username", { required: "Username is required" })}
                />
                {errors.username && (
                  <span className={styles.error}>{errors.username.message}</span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="password" className={styles.label}>
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className={styles.input}
                  {...register("password", { required: "Password is required" })}
                />
                {errors.password && (
                  <span className={styles.error}>{errors.password.message}</span>
                )}
              </div>

              <button
                type="submit"
                className={styles.button}
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            {message && (
              <p className={isError ? styles.errorMessage : styles.successMessage}>
                {message}
              </p>
            )}

            {needsVerification && verificationEmail && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={isResending}
                className={styles.button}
                style={{ marginTop: '0.5rem', backgroundColor: '#6c757d' }}
              >
                {isResending ? "Sending..." : "Resend Verification Email"}
              </button>
            )}

            <p className={styles.linkText}>
              Don&apos;t have an account? <Link href="/signup" className={styles.link}>Sign Up</Link>
            </p>
            <p className={styles.linkText} style={{ marginTop: '0.5rem' }}>
              <Link href="/" className={styles.link}>Back to Home</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
