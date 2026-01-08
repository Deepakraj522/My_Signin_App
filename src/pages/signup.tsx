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
        password: data.password,
      });

      if (response.data.success) {
        setIsError(false);
        setMessage("Account created successfully! You can now sign in.");
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        setMessage("Username already exists");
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
                    minLength: { value: 3, message: "Username must be at least 3 characters" }
                  })}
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
                  {...register("password", {
                    required: "Password is required",
                    minLength: { value: 6, message: "Password must be at least 6 characters" }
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
              Already have an account? <Link href="/" className={styles.link}>Sign In</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
