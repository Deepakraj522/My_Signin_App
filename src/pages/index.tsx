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

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  useEffect(() => {
    // Get returnUrl from query params (SSO redirect from other domain)
    const params = new URLSearchParams(window.location.search);
    const returnUrlParam = params.get('returnUrl');
    if (returnUrlParam) {
      setReturnUrl(returnUrlParam);
    }

    // Check if already logged in
    checkAuth(returnUrlParam);
  }, []);

  const checkAuth = async (returnUrlParam: string | null) => {
    try {
      const response = await axios.get(`${getApiBaseUrl()}/api/sso/check`, { timeout: 5000 });
      if (response.data.authenticated) {
        // Already logged in
        if (returnUrlParam) {
          // Generate SSO token and redirect back
          await redirectWithSSOToken(returnUrlParam);
          return; // Don't set isCheckingAuth false, we're redirecting
        } else {
          // Go to profile on this domain
          window.location.href = '/profile';
          return;
        }
      }
    } catch (error) {
      console.error('Auth check error:', error);
    }
    // Not authenticated or error - show login form
    setIsCheckingAuth(false);
  };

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

        if (returnUrl) {
          setMessage("Login successful! Redirecting...");
          setTimeout(() => redirectWithSSOToken(returnUrl), 500);
        } else {
          setMessage("Login successful! Redirecting to profile...");
          setTimeout(() => {
            window.location.href = "/profile";
          }, 1000);
        }
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setMessage("Invalid username or password");
      } else {
        setMessage("An error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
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

            <p className={styles.linkText}>
              Don&apos;t have an account? <Link href="/signup" className={styles.link}>Sign Up</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
