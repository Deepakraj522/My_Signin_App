import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import styles from "@/styles/Home.module.css";
import { getApiBaseUrl } from "@/utils/api";

// Configure axios to send cookies with requests
axios.defaults.withCredentials = true;

interface SignupForm {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export default function Signup() {
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupForm>();

  const password = watch("password");

  const onSubmit = async (data: SignupForm) => {
    setIsLoading(true);
    setMessage("");

    try {
      const response = await axios.post(`${getApiBaseUrl()}/api/signup`, {
        username: data.username,
        email: data.email,
        password: data.password,
      });

      if (response.data.success) {
        setIsError(false);
        setMessage("Account created! Please check your email to verify your account before signing in.");
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const errorMsg = error.response?.data?.error || "Username or email already exists";
        setMessage(errorMsg);
      } else if (axios.isAxiosError(error) && error.response?.data?.error) {
        setMessage(error.response.data.error);
      } else {
        setMessage("An error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Sign Up</title>
        <meta name="description" content="Create your account" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Sign Up</h1>

            {/* Google Sign-Up Button */}
            <button
              type="button"
              onClick={() => {
                const returnUrl = encodeURIComponent(`${window.location.origin}/home`);
                window.location.href = `${getApiBaseUrl()}/api/auth/google?returnUrl=${returnUrl}`;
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
                  {...register("username", {
                    required: "Username is required",
                    minLength: { value: 3, message: "Username must be at least 3 characters" },
                    maxLength: { value: 30, message: "Username must be 30 characters or less" },
                    pattern: { value: /^[a-zA-Z0-9_]+$/, message: "Only letters, numbers, and underscores allowed" }
                  })}
                />
                {errors.username && (
                  <span className={styles.error}>{errors.username.message}</span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="email" className={styles.label}>
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  className={styles.input}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Please enter a valid email address"
                    }
                  })}
                />
                {errors.email && (
                  <span className={styles.error}>{errors.email.message}</span>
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
                  {...register("password", {
                    required: "Password is required",
                    minLength: { value: 8, message: "Password must be at least 8 characters" },
                    validate: {
                      hasUppercase: (value) => /[A-Z]/.test(value) || "Must have at least one uppercase letter",
                      hasLowercase: (value) => /[a-z]/.test(value) || "Must have at least one lowercase letter",
                      hasNumber: (value) => /[0-9]/.test(value) || "Must have at least one number",
                    }
                  })}
                />
                {errors.password && (
                  <span className={styles.error}>{errors.password.message}</span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="confirmPassword" className={styles.label}>
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  className={styles.input}
                  {...register("confirmPassword", {
                    required: "Please confirm your password",
                    validate: value => value === password || "Passwords do not match"
                  })}
                />
                {errors.confirmPassword && (
                  <span className={styles.error}>{errors.confirmPassword.message}</span>
                )}
              </div>

              <button
                type="submit"
                className={styles.button}
                disabled={isLoading}
              >
                {isLoading ? "Creating account..." : "Sign Up"}
              </button>
            </form>

            {message && (
              <p className={isError ? styles.errorMessage : styles.successMessage}>
                {message}
              </p>
            )}

            <p className={styles.linkText}>
              Already have an account? <Link href="/signin" className={styles.link}>Sign In</Link>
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
